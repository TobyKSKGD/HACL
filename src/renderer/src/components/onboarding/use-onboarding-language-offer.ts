export type OnboardingLanguageOffer = { locale: string; name: string }

/** Built-in languages only; no community pack offers. */
export function useOnboardingLanguageOffer(
  _lastCompletedStep: number
): OnboardingLanguageOffer | null {
  return null
}
