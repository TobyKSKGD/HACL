import { getUiLanguageChoiceLabel, UI_LANGUAGE_CHOICES } from '@/i18n/supported-languages'
import { translate } from '@/i18n/i18n'

/** Built-in languages, labelled as the language picker lists them. */
export function useUiLanguagePickerLabels() {
  const choices = UI_LANGUAGE_CHOICES.map((choice) => getUiLanguageChoiceLabel(choice, translate))
  return { choices }
}
