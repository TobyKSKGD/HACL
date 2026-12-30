import { browserColorProbe } from '../../../../shared/color/browser-color-probe'
import { contrastRatio, mix, type Rgba } from '../../../../shared/color/rgba-contrast'

export const CHAT_SELECTION_MIX_TOKEN = '--chat-selection-mix'
export const CHAT_SELECTION_MIX = { light: 30, dark: 40 } as const
const MIN_TEXT_CONTRAST = 4.5
const MIN_VISIBLE_MIX = 15
const ORCA_LINK_BLUE = { light: '#0969da', dark: '#4493f8' } as const

function chatSelectionMixOver(text: Rgba, canvas: Rgba, hue: Rgba, base: 'light' | 'dark'): number {
  const deepest = CHAT_SELECTION_MIX[base]
  if (text[3] < 1 || canvas[3] < 1 || hue[3] < 1) {
    return deepest
  }
  for (let percent = deepest; percent >= MIN_VISIBLE_MIX; percent--) {
    if (contrastRatio(mix(hue, canvas, percent), text) >= MIN_TEXT_CONTRAST) {
      return percent
    }
  }
  return MIN_VISIBLE_MIX
}

export function terminalChatSelectionMix(
  colors: { foreground: string; background: string },
  chatBase: 'light' | 'dark',
  probe = browserColorProbe
): number {
  const text = probe(colors.foreground)
  const canvas = probe(colors.background)
  const hue = probe(ORCA_LINK_BLUE[chatBase])
  return text && canvas && hue
    ? chatSelectionMixOver(text, canvas, hue, chatBase)
    : CHAT_SELECTION_MIX[chatBase]
}
