import type { SectionId } from '../store/useUiStore'

export const PANEL_ID = 'dock-panel'
export const tabId = (section: SectionId) => `tab-${section}`
