import type { Localized } from '../config/catalog'

export const STRINGS = {
  'app.subtitle': {
    en: 'Wireless over-ear · Configurator',
    de: 'Wireless Over-Ear · Konfigurator',
  },
  'stage.label': { en: '3D preview of the headphones', de: '3D-Vorschau der Kopfhörer' },
  'panel.label': { en: 'Configuration options', de: 'Konfigurationsoptionen' },
  'lang.label': { en: 'Language', de: 'Sprache' },
  'nav.source': { en: 'Source', de: 'Quellcode' },
  'hint.controls': {
    en: 'Drag to rotate · Scroll to zoom',
    de: 'Ziehen zum Drehen · Scrollen zum Zoomen',
  },
  'section.shell': { en: 'Shell colour', de: 'Gehäusefarbe' },
  'section.finish': { en: 'Finish', de: 'Oberfläche' },
  'section.pad': { en: 'Cushions', de: 'Polster' },
  'section.padColor': { en: 'Cushion colour', de: 'Polsterfarbe' },
  'section.accent': { en: 'Accents', de: 'Akzente' },
  'section.engraving': { en: 'Engraving', de: 'Gravur' },
  'engraving.placeholder': {
    en: 'Your name or a short message',
    de: 'Dein Name oder eine kurze Nachricht',
  },
  'engraving.hint': {
    en: 'Laser-etched on the right ear cup. Letters, numbers and basic punctuation.',
    de: 'Lasergraviert auf der rechten Hörmuschel. Buchstaben, Zahlen und einfache Satzzeichen.',
  },
  'summary.optional': { en: 'optional', de: 'optional' },
  'summary.base': { en: 'Nimbus One', de: 'Nimbus One' },
  'summary.total': { en: 'Total', de: 'Gesamt' },
  'summary.included': { en: 'included', de: 'inklusive' },
  'summary.note': {
    en: 'Incl. VAT, free shipping within the EU. Ships in 5–7 days.',
    de: 'Inkl. MwSt., kostenloser Versand in der EU. Lieferung in 5–7 Tagen.',
  },
  'action.addToCart': { en: 'Add to cart', de: 'In den Warenkorb' },
  'action.share': { en: 'Share', de: 'Teilen' },
  'action.copied': { en: 'Link copied to clipboard', de: 'Link in die Zwischenablage kopiert' },
  'action.download': { en: 'Save image', de: 'Bild speichern' },
  'action.ar': { en: 'View in AR', de: 'In AR ansehen' },
  'action.reset': { en: 'Reset', de: 'Zurücksetzen' },
  'action.close': { en: 'Close', de: 'Schließen' },
  'cart.demo': {
    en: 'Demo only: this is where the configuration would be handed to the shop checkout.',
    de: 'Nur Demo: Hier würde die Konfiguration an den Shop-Checkout übergeben.',
  },
  'ar.title': { en: 'See it on your desk', de: 'Auf deinem Schreibtisch ansehen' },
  'ar.checking': { en: 'Checking AR support…', de: 'AR-Unterstützung wird geprüft…' },
  'ar.scan': {
    en: 'Scan the code with your phone to open exactly this configuration in augmented reality.',
    de: 'Scanne den Code mit deinem Handy, um genau diese Konfiguration in Augmented Reality zu öffnen.',
  },
  'ar.qrAlt': {
    en: 'QR code linking to this configuration',
    de: 'QR-Code mit Link zu dieser Konfiguration',
  },
  'ar.support': {
    en: 'Android: Chrome (WebXR) · iPhone and iPad: Safari (AR Quick Look)',
    de: 'Android: Chrome (WebXR) · iPhone und iPad: Safari (AR Quick Look)',
  },
  'ar.ready': {
    en: 'Your device supports AR. Point the camera at a table or the floor, then tap to place the headphones at real size.',
    de: 'Dein Gerät unterstützt AR. Richte die Kamera auf einen Tisch oder den Boden und tippe, um die Kopfhörer in Originalgröße zu platzieren.',
  },
  'ar.start': { en: 'Start AR', de: 'AR starten' },
  'ar.preparing': { en: 'Preparing model…', de: 'Modell wird vorbereitet…' },
  'ar.tap': {
    en: 'Move your phone slowly to find a surface, then tap to place.',
    de: 'Bewege das Handy langsam, um eine Fläche zu finden, dann tippe zum Platzieren.',
  },
  'ar.placed': { en: 'Placed. Walk around it.', de: 'Platziert. Geh einmal drum herum.' },
  'ar.move': { en: 'Move', de: 'Verschieben' },
  'ar.exit': { en: 'Exit AR', de: 'AR beenden' },
} as const satisfies Record<string, Localized>

export type StringKey = keyof typeof STRINGS
