import { paintableThemeColorOr } from '../../../../../shared/theme/theme-color-value-policy'

/** A two-tone chip of a theme's background and accent. */
export function ThemeColorSwatch({
  background,
  accent
}: {
  background: string
  accent: string
}): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="flex size-3.5 overflow-hidden rounded-sm ring-1 ring-border"
    >
      <span
        className="flex-1"
        style={{ background: paintableThemeColorOr(background, 'var(--background)') }}
      />
      <span
        className="flex-1"
        style={{ background: paintableThemeColorOr(accent, 'var(--primary)') }}
      />
    </span>
  )
}
