import { browserColorProbe } from '../../../../shared/color/browser-color-probe'
import { contrastRatio, mix, type Rgba } from '../../../../shared/color/rgba-contrast'

export const CHAT_HINT_MIX_TOKEN = '--chat-hint-mix'
const CHAT_HINT_MIX = { light: 72, dark: 73 } as const
const COMPOSER_MIX = { light: 0, dark: 8 } as const
export const CHAT_FAINT_MIX = { light: 100, dark: 83 } as const
export const TERMINAL_CHAT_MUTED_MIX = 62
const HINT_CONTRAST = 3

const painted = ([r, g, b, a]: Rgba): Rgba => [Math.round(r), Math.round(g), Math.round(b), a]

function chatHintMixOver(
  faint: Rgba,
  canvas: Rgba,
  foreground: Rgba,
  base: 'light' | 'dark'
): number {
  if (faint[3] < 1 || canvas[3] < 1 || foreground[3] < 1) {
    return CHAT_HINT_MIX[base]
  }
  const composer = painted(mix(foreground, canvas, COMPOSER_MIX[base]))
  for (let percent = 0; percent < 100; percent++) {
    if (contrastRatio(painted(mix(faint, canvas, percent)), composer) >= HINT_CONTRAST) {
      return percent
    }
  }
  return 100
}

export function terminalChatHintMix(
  colors: { foreground: string; background: string },
  chatBase: 'light' | 'dark',
  probe = browserColorProbe
): number {
  const foreground = probe(colors.foreground)
  const canvas = probe(colors.background)
  if (!foreground || !canvas) {
    return CHAT_HINT_MIX[chatBase]
  }
  const muted = mix(foreground, canvas, TERMINAL_CHAT_MUTED_MIX)
  const faint = mix(muted, canvas, CHAT_FAINT_MIX[chatBase])
  return chatHintMixOver(faint, canvas, foreground, chatBase)
}
