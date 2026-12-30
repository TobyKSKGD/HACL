import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useSystemPrefersDark } from '@/hooks/theme/use-system-prefers-dark'

/** The mode the Appearance setting asks for. */
export function useSettingsDarkTheme(): boolean {
  const theme = useAppStoreKey('settings', (settings) => settings?.theme ?? 'system')
  const systemPrefersDark = useSystemPrefersDark()
  return theme === 'system' ? systemPrefersDark : theme === 'dark'
}

export function useDocumentDarkTheme(): boolean {
  return useSettingsDarkTheme()
}
