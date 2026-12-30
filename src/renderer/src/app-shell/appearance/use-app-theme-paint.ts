import { useEffect } from 'react'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useSettingsDarkTheme } from '@/hooks/theme/use-document-dark-theme'
import { applyDocumentTheme } from './document-theme'
import { syncTitleBarOverlayColors } from '../chrome/sync-title-bar-overlay-colors'

export type AppThemePaintState = {
  theme: GlobalSettings['theme'] | undefined
  dark: boolean
  requestedDark: boolean
}

/** Paints the document in the selected mode. Every HACL window runs this. */
export function useAppThemePaint(): AppThemePaintState {
  const theme = useAppStoreKey('settings', (settings) => settings?.theme)
  const requestedDark = useSettingsDarkTheme()
  const dark = requestedDark

  useEffect(() => {
    if (theme) {
      applyDocumentTheme(dark ? 'dark' : 'light')
      syncTitleBarOverlayColors()
    }
  }, [theme, dark])

  return { theme, dark, requestedDark }
}

/** First paint of a pop-out window: its mode. */
export function applyStartupAppTheme(settings: GlobalSettings | null): void {
  applyDocumentTheme(settings?.theme ?? 'system', { disableTransitions: false })
}
