import { useState } from 'react'
import { normalizeUiLanguage, type UiLanguage } from '../../../../../shared/i18n/ui-language'
import { LanguagePickerDialog } from '@/components/languages/LanguagePickerDialog'
import { useUiLanguageSelection } from '@/components/languages/use-ui-language-selection'
import { useLanguageReadiness } from '@/i18n/language-readiness'
import { UI_LANGUAGE_CHOICES, getUiLanguageNativeLabel } from '@/i18n/supported-languages'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsRow } from '../form-controls/SettingsFormControls'
import {
  SettingsSearchableSelect,
  type SettingsSearchableSelectOption
} from '../form-controls/SettingsSearchableSelect'
import { getLanguageEntries } from './appearance-search'

const LANGUAGE_ROW_ID = 'appearance-language-row'

type AppearanceLanguageSettingProps = {
  uiLanguage: UiLanguage
  forceVisible: boolean
}

export function AppearanceLanguageSetting({
  uiLanguage,
  forceVisible
}: AppearanceLanguageSettingProps): React.JSX.Element {
  const t = useTranslate()
  const [browserOpen, setBrowserOpen] = useState(false)
  const detectionStatus = useLanguageReadiness((state) => state.detection?.status)
  const selection = useUiLanguageSelection({
    onboarding: false,
    onClose: () => {},
    disabled: false
  })
  const settings = useAppStoreKey('settings')
  const languageEntry = getLanguageEntries()[0]
  const languageTitle = t('settings.appearance.language.title', 'Language')
  const options: SettingsSearchableSelectOption[] = UI_LANGUAGE_CHOICES.map((choice) => {
    const label =
      choice.value === 'system' && detectionStatus === 'unsupported'
        ? t('languages.systemResolved', '{{system}} ({{language}})', {
            system: t('settings.appearance.language.system', 'System'),
            language: getUiLanguageNativeLabel('en')
          })
        : choice.value === 'system'
          ? t('settings.appearance.language.system', 'System')
          : getUiLanguageNativeLabel(choice.value)
    return {
      value: choice.value,
      label,
      keywords: [choice.value],
      lang: choice.value === 'system' ? undefined : choice.value
    }
  })
  if (!options.some((option) => option.value === uiLanguage)) {
    options.push({
      value: uiLanguage,
      label: t(
        'auto.components.settings.AppearanceInterfaceSection.languageUnavailable',
        '{{value0}} (unavailable)',
        { value0: uiLanguage }
      ),
      disabled: true
    })
  }
  return (
    <SearchableSetting
      title={languageTitle}
      description={languageEntry?.description}
      keywords={languageEntry?.keywords ?? []}
      forceVisible={forceVisible}
      id="appearance-language"
    >
      <SettingsRow
        id={LANGUAGE_ROW_ID}
        label={languageTitle}
        description={selection.error ?? undefined}
        control={
          <SettingsSearchableSelect
            ariaLabel={languageTitle}
            value={settings?.uiLanguage ?? uiLanguage}
            groups={[{ key: 'built-in', options }]}
            allowReselect
            disabled={selection.selecting !== null}
            onValueChange={(value) => {
              const next = normalizeUiLanguage(value)
              const label = options.find((option) => option.value === next)?.label ?? next
              void selection.choose(next, label)
            }}
            searchPlaceholder={t(
              'auto.components.settings.SettingsSearchableSelect.searchLanguages',
              'Search languages…'
            )}
          />
        }
      />
      <LanguagePickerDialog
        open={browserOpen}
        onOpenChange={setBrowserOpen}
        returnFocus={() =>
          document.querySelector<HTMLElement>(`#${LANGUAGE_ROW_ID} button[role="combobox"]`)
        }
      />
    </SearchableSetting>
  )
}
