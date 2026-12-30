import type { GlobalSettings } from './global-settings-types'

/** A code editor theme: the built-in light or dark colors. */
export type CodeEditorThemeChoice = 'light' | 'dark'

/** An app theme slot's source: colors derived from the active terminal theme, or null for built-in. */
export type AppThemeSlotSelection = 'match-terminal'

/** Appearance theme choices, composed into GlobalSettings. */
export type AppearanceThemeSettings = {
  /** App theme painted while HACL is light; null keeps the built-in colors. */
  pluginAppThemeLight?: AppThemeSlotSelection | null
  /** App theme painted while HACL is dark; null keeps the built-in colors. */
  pluginAppThemeDark?: AppThemeSlotSelection | null
  /** Code editor colors while HACL is light; null follows the app theme. */
  editorThemeLight?: CodeEditorThemeChoice | null
  /** Code editor colors while HACL is dark; null follows the app theme. */
  editorThemeDark?: CodeEditorThemeChoice | null
}

export const MATCH_TERMINAL_APP_THEME = 'match-terminal' satisfies AppThemeSlotSelection

export function pluginAppThemeSlotUpdate(
  base: 'light' | 'dark',
  id: AppThemeSlotSelection | null
): Pick<GlobalSettings, 'pluginAppThemeLight'> | Pick<GlobalSettings, 'pluginAppThemeDark'> {
  return base === 'dark' ? { pluginAppThemeDark: id } : { pluginAppThemeLight: id }
}

export function editorThemeSlotUpdate(
  base: 'light' | 'dark',
  choice: CodeEditorThemeChoice | null
): Pick<GlobalSettings, 'editorThemeLight'> | Pick<GlobalSettings, 'editorThemeDark'> {
  return base === 'dark' ? { editorThemeDark: choice } : { editorThemeLight: choice }
}

/** Unvalidated appearance theme keys as a settings write or load carries them. */
export type AppearanceThemeSettingsInput = {
  [Key in keyof AppearanceThemeSettings]?: unknown
}

function appThemeSlot(value: unknown): AppThemeSlotSelection | null {
  return value === MATCH_TERMINAL_APP_THEME ? MATCH_TERMINAL_APP_THEME : null
}

function editorThemeChoice(value: unknown): CodeEditorThemeChoice | null {
  return value === 'light' || value === 'dark' ? value : null
}

/** Bounds appearance theme settings on every write and load; only keys present in `input` return. */
export function normalizeAppearanceThemeSettings(
  input: AppearanceThemeSettingsInput
): Partial<AppearanceThemeSettings> {
  const result: Partial<AppearanceThemeSettings> = {}
  if ('pluginAppThemeLight' in input) {
    result.pluginAppThemeLight = appThemeSlot(input.pluginAppThemeLight)
  }
  if ('pluginAppThemeDark' in input) {
    result.pluginAppThemeDark = appThemeSlot(input.pluginAppThemeDark)
  }
  if ('editorThemeLight' in input) {
    result.editorThemeLight = editorThemeChoice(input.editorThemeLight)
  }
  if ('editorThemeDark' in input) {
    result.editorThemeDark = editorThemeChoice(input.editorThemeDark)
  }
  return result
}

type MatchTerminalSidebarSettings = Partial<
  Pick<GlobalSettings, 'pluginAppThemeLight' | 'pluginAppThemeDark' | 'leftSidebarAppearanceMode'>
>

export function hasLegacyMatchTerminalSidebar(settings: MatchTerminalSidebarSettings): boolean {
  return (
    settings.leftSidebarAppearanceMode === 'match-terminal' &&
    settings.pluginAppThemeLight !== MATCH_TERMINAL_APP_THEME &&
    settings.pluginAppThemeDark !== MATCH_TERMINAL_APP_THEME
  )
}

export function syncLegacyMatchTerminalSidebar(
  settings: MatchTerminalSidebarSettings,
  legacyWrite: boolean
): Required<MatchTerminalSidebarSettings> {
  const slot = (value: AppThemeSlotSelection | null | undefined): AppThemeSlotSelection | null =>
    value ?? (legacyWrite ? MATCH_TERMINAL_APP_THEME : null)
  const pluginAppThemeLight = slot(settings.pluginAppThemeLight)
  const pluginAppThemeDark = slot(settings.pluginAppThemeDark)
  const matches =
    pluginAppThemeLight === MATCH_TERMINAL_APP_THEME ||
    pluginAppThemeDark === MATCH_TERMINAL_APP_THEME
  return {
    pluginAppThemeLight,
    pluginAppThemeDark,
    leftSidebarAppearanceMode:
      settings.leftSidebarAppearanceMode === 'tinted'
        ? 'tinted'
        : matches
          ? 'match-terminal'
          : 'default'
  }
}

/** The settings write that keeps the sidebar value in step; empty when it touches neither. */
export function legacyMatchTerminalSidebarWrite(
  current: MatchTerminalSidebarSettings,
  updates: Partial<GlobalSettings>
): Partial<GlobalSettings> {
  if (
    !('pluginAppThemeLight' in updates) &&
    !('pluginAppThemeDark' in updates) &&
    !('leftSidebarAppearanceMode' in updates)
  ) {
    return {}
  }
  const legacyWrite =
    updates.leftSidebarAppearanceMode === 'match-terminal' &&
    !('pluginAppThemeLight' in updates) &&
    !('pluginAppThemeDark' in updates)
  return syncLegacyMatchTerminalSidebar({ ...current, ...updates }, legacyWrite)
}
