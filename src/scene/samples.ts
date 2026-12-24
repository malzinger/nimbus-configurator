import {
  Mesh,
  PerspectiveCamera,
  Scene,
  type BufferGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three'
import {
  ACCENTS,
  FINISHES,
  PAD_COLORS,
  PAD_MATERIALS,
  SHELL_COLORS,
  findOption,
  type Config,
} from '../config/catalog'
import type { SectionId } from '../store/useUiStore'
import {
  ACCENT_PRESET,
  FINISH_PRESETS,
  PAD_PRESETS,
  createSampleMaterial,
  type SurfacePreset,
} from './materials'
import { createOutline } from './shape/outline'
import { createDisc } from './shape/solids'

export interface SampleRequest {
  readonly key: string
  readonly preset: SurfacePreset
  readonly hex: string
}

export const shellSampleKey = (shell: string, finish: string) => `shell:${shell}:${finish}`
export const padSampleKey = (pad: string, color: string) => `pad:${pad}:${color}`
export const accentSampleKey = (accent: string) => `accent:${accent}`

const shellSample = (shell: Config['shell'], finish: Config['finish']): SampleRequest => ({
  key: shellSampleKey(shell, finish),
  preset: FINISH_PRESETS[finish],
  hex: findOption(SHELL_COLORS, shell).hex,
})
const padSample = (pad: Config['pad'], color: Config['padColor']): SampleRequest => ({
  key: padSampleKey(pad, color),
  preset: PAD_PRESETS[pad],
  hex: findOption(PAD_COLORS, color).hex,
})

/** Samples the dock needs for the current build, the open group first. */
export function requiredSamples(config: Config, section: SectionId): SampleRequest[] {
  const groups: Record<SectionId, SampleRequest[]> = {
    shell: SHELL_COLORS.map((option) => shellSample(option.id, config.finish)),
    finish: FINISHES.map((option) => shellSample(config.shell, option.id)),
    pad: [
      ...PAD_MATERIALS.map((option) => padSample(option.id, config.padColor)),
      ...PAD_COLORS.map((option) => padSample(config.pad, option.id)),
    ],
    accent: ACCENTS.map((option) => ({
      key: accentSampleKey(option.id),
      preset: ACCENT_PRESET,
      hex: option.hex,
    })),
    engraving: [],
  }
  return [...groups[section], ...groups.shell, ...groups.finish, ...groups.pad, ...groups.accent]
}

export const SAMPLE_PIXELS = 160

/**
 * Photographs a small domed sample with the real material under the real
 * studio light. It uses a corner of the visible canvas; the regular frame is
 * drawn right afterwards, so nobody sees it.
 */
export class SamplePhotographer {
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(24, 1, 0.1, 10)
  private readonly geometry: BufferGeometry
  private readonly sample = createSampleMaterial()
  private readonly canvas = document.createElement('canvas')

  constructor() {
    const radii = [
      1, 0.998, 0.992, 0.98, 0.96, 0.93, 0.89, 0.84, 0.77, 0.68, 0.56, 0.42, 0.26, 0.1, 0,
    ]
    this.geometry = createDisc(
      createOutline(0.5, 0.5, 2.7, 96),
      0,
      radii,
      (s) => 0.2 * (1 - s ** 4) ** 0.5,
      { uv: 'planar', tile: 0.62 },
    )
    this.scene.add(new Mesh(this.geometry, this.sample.material))
    this.camera.position.set(0.5, 1.0, 2.35)
    this.camera.lookAt(0, 0, 0.06)
    this.canvas.width = this.canvas.height = SAMPLE_PIXELS
  }

  /** Compiles the shader in the background, so the first sample does not stall the page. */
  async prepare(gl: WebGLRenderer, environment: Texture): Promise<void> {
    this.scene.environment = environment
    await gl.compileAsync(this.scene, this.camera)
  }

  shoot(gl: WebGLRenderer, environment: Texture, { preset, hex }: SampleRequest): string {
    this.sample.style(preset, hex)
    this.scene.environment = environment

    const logical = SAMPLE_PIXELS / gl.getPixelRatio()
    const { width, height } = gl.domElement
    const ratio = gl.getPixelRatio()
    gl.setScissorTest(true)
    gl.setScissor(0, 0, logical, logical)
    gl.setViewport(0, 0, logical, logical)
    gl.render(this.scene, this.camera)

    const ctx = this.canvas.getContext('2d')
    ctx?.clearRect(0, 0, SAMPLE_PIXELS, SAMPLE_PIXELS)
    ctx?.drawImage(
      gl.domElement,
      0,
      height - SAMPLE_PIXELS,
      SAMPLE_PIXELS,
      SAMPLE_PIXELS,
      0,
      0,
      SAMPLE_PIXELS,
      SAMPLE_PIXELS,
    )

    gl.setScissorTest(false)
    gl.setViewport(0, 0, width / ratio, height / ratio)
    gl.setScissor(0, 0, width / ratio, height / ratio)
    return this.canvas.toDataURL('image/png')
  }

  dispose(): void {
    this.geometry.dispose()
    this.sample.material.dispose()
  }
}
