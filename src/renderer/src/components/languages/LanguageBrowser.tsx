import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useLanguageReadiness } from '@/i18n/language-readiness'
import {
  getRendererLanguageDetection,
  SUPPORTED_UI_LOCALES
} from '../../../../shared/i18n/ui-locale'
import { isPluginUiLanguage, UI_LANGUAGE_SYSTEM } from '../../../../shared/i18n/ui-language'
import { getUiLanguageNativeLabel } from '@/i18n/supported-languages'
import { foldSearchText } from '#shared/locale-lowercase-index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { LanguagePickerView, type LanguagePickerRow } from './LanguagePickerView'
import { useUiLanguageSelection } from './use-ui-language-selection'

export function LanguageBrowser({
  onboarding = false,
  initialQuery = '',
  onClose
}: {
  onboarding?: boolean
  initialQuery?: string
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const settings = useAppStoreKey('settings')
  const detection =
    useLanguageReadiness((state) => state.detection) ?? getRendererLanguageDetection()
  const catalogError = useLanguageReadiness((state) => state.error)
  const selection = useUiLanguageSelection({ onboarding, onClose, disabled: false })
  const [query, setQuery] = useState(initialQuery)
  const current = catalogError ? null : settings?.uiLanguage
  const busy = selection.selecting !== null
  const needle = foldSearchText(query.trim())
  const matches = (...terms: string[]): boolean => foldSearchText(terms.join(' ')).includes(needle)
  const systemName = t('settings.appearance.language.system', 'System')
  const rows: LanguagePickerRow[] = [
    ...(matches(systemName, 'system')
      ? [
          {
            id: UI_LANGUAGE_SYSTEM,
            name: systemName,
            selected: current === UI_LANGUAGE_SYSTEM,
            busy: selection.selecting === UI_LANGUAGE_SYSTEM,
            onSelect: () => void selection.choose(UI_LANGUAGE_SYSTEM, systemName)
          }
        ]
      : []),
    ...SUPPORTED_UI_LOCALES.flatMap((locale) => {
      const native = getUiLanguageNativeLabel(locale)
      if (!matches(native, locale)) {
        return []
      }
      return [
        {
          id: locale,
          name: native,
          hint: locale === native ? undefined : locale,
          selected: current === locale,
          device: detection.status === 'supported' && detection.locale === locale,
          busy: selection.selecting === locale,
          onSelect: () => void selection.choose(locale, native)
        }
      ]
    })
  ]
  const failedId = catalogError ? (settings?.uiLanguage ?? null) : null
  const failedBuiltInId =
    failedId && failedId !== UI_LANGUAGE_SYSTEM && !isPluginUiLanguage(failedId) ? failedId : null
  const failedName = failedBuiltInId
    ? getUiLanguageNativeLabel(failedBuiltInId)
    : t('languages.yourLanguage', 'Your language')
  return (
    <LanguagePickerView
      onboarding={onboarding}
      query={query}
      onQueryChange={setQuery}
      rows={rows}
      busy={busy}
      failedLanguage={failedId ? { name: failedName } : null}
      onRetryLanguage={() => {
        if (failedId) {
          void selection.choose(failedId, failedName)
        }
      }}
      error={selection.error}
      onDone={onClose}
    />
  )
}
