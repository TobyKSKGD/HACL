import { useCallback, useEffect, useRef } from 'react'
import { AlertCircle, Check, RotateCw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export type LanguagePickerRow = {
  id: string
  name: string
  hint?: string
  selected: boolean
  busy?: boolean
  device?: boolean
  onSelect: () => void
}

export type LanguagePickerViewProps = {
  onboarding: boolean
  query: string
  rows: readonly LanguagePickerRow[]
  busy: boolean
  failedLanguage: { name: string } | null
  onRetryLanguage: () => void
  error: string | null
  onQueryChange: (query: string) => void
  onDone: () => void
}

export function LanguagePickerView(props: LanguagePickerViewProps): React.JSX.Element {
  const t = useTranslate()
  const { onboarding, busy, rows, query } = props
  const listRef = useRef<HTMLDivElement | null>(null)
  const setList = useCallback((node: HTMLDivElement | null) => {
    listRef.current = node
  }, [])
  useEffect(() => {
    const list = listRef.current
    const anchor = list?.querySelector<HTMLElement>('[data-scroll-anchor]')
    if (list && anchor && anchor.offsetTop + anchor.offsetHeight > list.clientHeight) {
      list.scrollTop = anchor.offsetTop - list.clientHeight / 2
    }
  }, [])
  const notice = 'flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground'
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-1.5 px-5 pt-5 pr-12 pb-4">
        <DialogTitle>{t('onboarding.language.title', 'Display language')}</DialogTitle>
        <DialogDescription>
          {t('languages.descriptionBuiltIn', 'Choose a built-in display language.')}
        </DialogDescription>
      </div>
      <div className="flex flex-col gap-3 px-5 pb-2">
        <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-background/60 px-3 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 dark:bg-input/30">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Input
            surface="embedded"
            value={query}
            onChange={(event) => props.onQueryChange(event.target.value)}
            data-picker-autofocus=""
            aria-label={t('languages.search', 'Search languages')}
            placeholder={t('languages.searchPlaceholder', 'Search languages')}
          />
        </div>
        {props.failedLanguage && (
          <p role="alert" className={notice}>
            <AlertCircle aria-hidden="true" className="size-3.5 shrink-0 text-destructive" />
            {t('languages.languageDidNotLoad', '{{language}} didn’t load.', {
              language: props.failedLanguage.name
            })}
            <Button
              size="xs"
              variant="link"
              className="-ml-1"
              disabled={busy}
              onClick={props.onRetryLanguage}
            >
              <RotateCw />
              {t('languages.retry', 'Retry')}
            </Button>
          </p>
        )}
      </div>
      <div
        ref={setList}
        className="scrollbar-sleek relative max-h-[min(56vh,28rem)] min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-3"
        aria-busy={busy}
      >
        {rows.length === 0 ? (
          <p
            role="status"
            className="flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground"
          >
            {t('languages.noMatches', 'No languages match “{{query}}”.', { query: query.trim() })}
          </p>
        ) : (
          <ul className="flex flex-col">
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  data-scroll-anchor={row.selected ? '' : undefined}
                  aria-current={row.selected ? 'true' : undefined}
                  aria-busy={row.busy || undefined}
                  disabled={row.selected || row.busy}
                  onClick={row.onSelect}
                  className={cn(
                    'flex min-h-9 w-full items-center gap-3 rounded-md px-3 py-1.5 text-left outline-none transition-colors',
                    'focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    row.selected ? 'bg-accent/50' : 'hover:bg-accent/60'
                  )}
                >
                  <span className="flex min-w-0 flex-1 items-baseline gap-2">
                    <span className="shrink-0 truncate text-sm font-medium text-foreground">
                      {row.name}
                    </span>
                    {row.hint && (
                      <span className="truncate text-[13px] text-muted-foreground">{row.hint}</span>
                    )}
                  </span>
                  {row.selected && (
                    <span className="flex shrink-0 items-center text-foreground">
                      <Check className="size-4" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {props.error && (
        <p role="alert" className="px-5 pb-2 text-xs text-destructive">
          {props.error}
        </p>
      )}
      <div className="@container flex items-center justify-end gap-2 px-5 pt-3 pb-5">
        <Button size="sm" variant={onboarding ? 'default' : 'outline'} onClick={props.onDone}>
          {onboarding ? t('languages.continue', 'Continue') : t('languages.done', 'Done')}
        </Button>
      </div>
    </div>
  )
}
