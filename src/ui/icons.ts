import type { UpgradeId } from '../game/types.ts'

export type IconName = UpgradeId | 'soundOn' | 'soundOff' | 'rig' | 'claims' | 'survey' | 'crew' | 'bureau'

function svg(body: string): string {
  return `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${body}</svg>`
}

export const iconSvg: Record<IconName, string> = {
  drill: svg(
    '<path d="M6.2 14.2 16.2 4.2a2.6 2.6 0 0 1 3.7 3.7L9.9 17.9z"/><path d="M12.2 16.4 23.5 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  ),
  drone: svg(
    '<path d="M16 2.8 28 22.2H4z"/><path d="M10.5 22.2h11L20 27.2h-8z"/><circle cx="16" cy="14.2" r="2" fill="#07111c"/>',
  ),
  refinery: svg(
    '<path d="M12 3h8v2h-2v4.2l5.2 9.2A6.2 6.2 0 0 1 17.6 29h-3.2a6.2 6.2 0 0 1-5.6-10.6L14 9.2V5h-2z"/><path d="M11 20.5h10" fill="none" stroke="#07111c" stroke-width="1.6"/>',
  ),
  overclock: svg('<path d="M18.2 2.5 7.5 17.2h6.4l-1.6 12.3L24.5 13.4h-6.6z"/>'),
  catalyst: svg('<path d="M16 3.2 25.2 8.6v10.8L16 28.8 6.8 19.4V8.6z"/>'),
  core: svg(
    '<circle cx="16" cy="16" r="4.2"/><circle cx="16" cy="16" r="9.2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"/>',
  ),
  soundOn: svg(
    '<path d="M6 12h4.2L16 6.2v19.6L10.2 20H6z"/><path d="M20.5 11.2a6.2 6.2 0 0 1 0 9.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M23.4 8.2a10 10 0 0 1 0 15.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  ),
  soundOff: svg(
    '<path d="M6 12h4.2L16 6.2v19.6L10.2 20H6z"/><path d="M21 13.2 27 19.2M27 13.2 21 19.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  ),
  rig: svg(
    '<path d="M6.2 14.2 16.2 4.2a2.6 2.6 0 0 1 3.7 3.7L9.9 17.9z"/><path d="M12.2 16.4 23.5 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  ),
  claims: svg(
    '<circle cx="16" cy="16" r="8.2"/><path d="M8.2 15.2c2.2.8 3.4 1.2 5.2-.2 1.6-1.2 2.8-.4 4.4.6 1.4.8 2.6.4 5.8-1.2" fill="none" stroke="#07111c" stroke-width="1.4"/><circle cx="21.5" cy="11.5" r="1.2" fill="#07111c"/>',
  ),
  survey: svg('<path d="M6 20h4v7H6zM14 13h4v14h-4zM22 7h4v20h-4z"/>'),
  crew: svg('<circle cx="11" cy="11" r="3.2"/><circle cx="21" cy="12" r="2.6"/><path d="M4.5 24c1.2-4 3.6-6 6.5-6s5.3 2 6.5 6"/><path d="M18 24c.6-3 2.2-4.6 4.2-4.6 2 0 3.4 1.6 4.3 4.6"/>'),
  bureau: svg('<path d="M8 14h16v12H8z"/><path d="M6 14l10-8 10 8"/><path d="M14 26v-6h4v6"/>'),
}
