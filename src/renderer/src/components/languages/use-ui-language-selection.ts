import { useEffect, useRef, useState } from 'react'
import type { UiLanguage } from '../../../../shared/i18n/ui-language'
import { useTranslate } from '@/i18n/use-translate'
import { useLanguageReadiness } from '@/i18n/language-readiness'
import { track } from '@/diagnostics/telemetry/telemetry'
import { useAppStore } from '@/store'
import { onboardingLanguageMetadata } from '../onboarding/onboarding-language-telemetry'
import { selectUiLanguage } from './language-selection'

export function useUiLanguageSelection({
  onboarding,
  onClose,
  disabled
}: {
  onboarding: boolean
  onClose: () => void
  disabled: boolean
  announce?: boolean
}) {
  const t = useTranslate()
  const [selecting, setSelecting] = useState<UiLanguage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const selectionPending = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    const unsubscribeSettings = useAppStore.subscribe((state, previous) => {
      if (
        state.settings !== previous.settings &&
        state.settings?.uiLanguage !== previous.settings?.uiLanguage
      ) {
        setError(null)
      }
    })
    const unsubscribeReadiness = useLanguageReadiness.subscribe((state, previous) => {
      if (state.error !== previous.error) {
        setError(null)
      }
    })
    return () => {
      mounted.current = false
      unsubscribeSettings()
      unsubscribeReadiness()
    }
  }, [])
  const choose = async (language: UiLanguage, name: string): Promise<void> => {
    if (selectionPending.current || disabled) {
      return
    }
    selectionPending.current = true
    setSelecting(language)
    setError(null)
    try {
      if (await selectUiLanguage(language, () => mounted.current)) {
        if (onboarding) {
          track('onboarding_language_changed', {
            ...onboardingLanguageMetadata(),
            selected_language: language
          })
        }
        void name
        if (mounted.current && !onboarding) {
          onClose()
        }
      }
    } catch {
      if (mounted.current) {
        setError(t('languages.changeFailed', 'Could not change language. Try again.'))
      }
    }
    selectionPending.current = false
    if (mounted.current) {
      setSelecting(null)
    }
  }
  return { selecting, error, choose }
}
