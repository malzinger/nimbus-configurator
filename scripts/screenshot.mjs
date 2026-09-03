/**
 * Renders the README screenshots with a locally installed Chromium-based
 * browser (Edge or Chrome), so nothing has to be downloaded.
 *
 *   npm run build && npm run preview     # in one terminal
 *   npm run screenshot [baseUrl]         # in another; default http://localhost:4173
 */
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'

const base = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '')

const candidates = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const executablePath = candidates.find((path) => existsSync(path))
if (!executablePath) {
  console.error('No Chromium-based browser found. Set BROWSER_PATH to one.')
  process.exit(1)
}

const shots = [
  {
    name: 'hero',
    query: '?shell=midnight&finish=anodized&pad=nappa&padColor=tan&accent=gold&text=FrieDev',
    width: 1600,
    height: 1000,
  },
  {
    name: 'sage',
    query: '?shell=sage&finish=matte&pad=velour&padColor=cream&accent=copper',
    width: 1600,
    height: 1000,
  },
  {
    name: 'burgundy',
    query: '?shell=burgundy&finish=gloss&pad=nappa&padColor=black&accent=blackchrome&text=ONE',
    width: 1600,
    height: 1000,
  },
  {
    name: 'mobile',
    query: '?shell=silver&finish=anodized&pad=protein&padColor=charcoal&accent=steel',
    width: 430,
    height: 932,
    mobile: true,
  },
]

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle'],
})

await mkdir('docs', { recursive: true })
try {
  for (const shot of shots) {
    const page = await browser.newPage()
    await page.setViewport({
      width: shot.width,
      height: shot.height,
      deviceScaleFactor: shot.mobile ? 2 : 1,
      isMobile: Boolean(shot.mobile),
      hasTouch: Boolean(shot.mobile),
    })
    await page.goto(`${base}/${shot.query}`, { waitUntil: 'networkidle0' })
    // intro camera move + contact shadow accumulation
    await new Promise((resolve) => setTimeout(resolve, 4000))
    const file = `docs/${shot.name}.png`
    await page.screenshot({ path: file })
    console.log(`saved ${file}`)
    await page.close()
  }
} finally {
  await browser.close()
}
