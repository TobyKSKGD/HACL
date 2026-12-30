import type { CodeEditorThemeChoice } from '../../../../../shared/settings/appearance-theme-settings'

type ThemeBase = 'light' | 'dark'

/** Colors for the code surfaces HACL paints itself (notebook cells, code excerpts, prompt box). */
export type CodeEditorColors = {
  background: string
  foreground: string
  mutedForeground: string
  border: string
}

/** An editor theme chosen apart from the app theme; its base can differ from the app's mode. */
export type CodeEditorThemeOverride = { base: ThemeBase; colors: CodeEditorColors }

export type CodeEditorTheme = {
  /** Null while the editor follows the app theme. */
  override: CodeEditorThemeOverride | null
}

// Why Monaco's own vs / vs-dark colors: HACL's code surfaces must match what Monaco paints.
const BUILT_IN_COLORS: Record<ThemeBase, CodeEditorColors> = {
  light: {
    background: '#fffffe',
    foreground: '#000000',
    mutedForeground: '#237893',
    border: '#c8c8c8'
  },
  dark: {
    background: '#1e1e1e',
    foreground: '#d4d4d4',
    mutedForeground: '#858585',
    border: '#454545'
  }
}

export function findCodeEditorTheme(
  choice: CodeEditorThemeChoice | null | undefined
): ThemeBase | null {
  return choice === 'light' || choice === 'dark' ? choice : null
}

export function resolveCodeEditorTheme(input: {
  dark: boolean
  selected: ThemeBase | null
}): CodeEditorTheme {
  const appBase: ThemeBase = input.dark ? 'dark' : 'light'
  const selected = input.selected
  if (selected === null || selected === appBase) {
    return { override: null }
  }
  return { override: { base: selected, colors: BUILT_IN_COLORS[selected] } }
}

const COLOR_PROPERTIES = [
  ['background', '--code-editor-background'],
  ['foreground', '--code-editor-foreground'],
  ['mutedForeground', '--code-editor-muted-foreground'],
  ['border', '--code-editor-border']
] as const

type CodeEditorColorsRoot = Pick<HTMLElement, 'dataset'> & {
  style: Pick<CSSStyleDeclaration, 'setProperty' | 'removeProperty'>
}

/** Publishes an override's colors on the root; `.code-editor-colors` surfaces read them. */
export function paintCodeEditorColors(
  override: CodeEditorThemeOverride | null,
  root: CodeEditorColorsRoot = document.documentElement
): void {
  for (const [key, property] of COLOR_PROPERTIES) {
    if (override) {
      root.style.setProperty(property, override.colors[key])
    } else {
      root.style.removeProperty(property)
    }
  }
  if (override) {
    root.dataset.codeEditorTheme = override.base
  } else {
    delete root.dataset.codeEditorTheme
  }
}
