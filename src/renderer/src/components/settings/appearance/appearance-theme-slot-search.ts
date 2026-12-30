import type { SettingsSearchEntry } from '../search/settings-search'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'
import { searchKeywords } from '../search/settings-search-keywords'

export const getThemeEntries = createLocalizedCatalog((): SettingsSearchEntry[] => [
  {
    title: translate('auto.components.settings.appearance.search.71e06350b4', 'Theme'),
    description: translate(
      'auto.components.settings.appearance.search.0709c794f7',
      'Choose how HACL looks in the app window.'
    ),
    keywords: searchKeywords([
      ['auto.components.settings.appearance.search.262fe1d24f', 'dark'],
      ['auto.components.settings.appearance.search.44d873fd18', 'light'],
      ['auto.components.settings.appearance.search.3a9b69d734', 'system']
    ])
  }
])
