import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'

/** Settings a look writes; the rest of GlobalSettings is never touched by a pick. */
export type ThemeLookSettings = Pick<GlobalSettings, 'theme'>

export function captureThemeLookSettings(settings: GlobalSettings): ThemeLookSettings {
  return { theme: settings.theme }
}
