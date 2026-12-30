import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, CheckCheck, Search, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { formatAgentTypeLabel } from '#shared/agent-status/presentation/agent-type-label'
import type { SidebarThread } from '../thread-record'
import { useCompletedSearch } from './use-completed-search'
import { branchName, sessionKey, setCategoryArchived } from './session-tree'
import type { TreeControls, TreePanel } from './SessionCategories'
import { threadRowTitle } from './thread-list-title'
import { ThreadAgentIcon } from './ThreadRowMarks'
import { threadDoneAt, type ThreadRecords } from './thread-sort'
import type { UnifiedThreadActions } from './unified-threads-store'
import { UnifiedThreadMenu } from './UnifiedThreadMenu'

const PAGE_SIZE = 30
function Filter({
  label,
  choices,
  value,
  change
}: {
  label: string
  choices: Map<string, string>
  value: string
  change: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={change}>
      <SelectTrigger size="sm" aria-label={label} className="max-w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="*">{label}</SelectItem>
        {[...choices].map(([id, name]) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function CompletedSessions({
  panel,
  controls,
  archived,
  actions,
  records
}: {
  panel: Extract<TreePanel, { kind: 'completed' }>
  controls: TreeControls
  archived: readonly SidebarThread[]
  actions: UnifiedThreadActions
  records: ThreadRecords
}) {
  const t = useTranslate()
  const locale = useIntlLocale()
  const { tree, show } = controls
  const { project } = panel
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(panel.category?.id ?? '*')
  const [agent, setAgent] = useState('*')
  const [branch, setBranch] = useState('*')
  const [period, setPeriod] = useState('*')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const container = useRef<HTMLElement>(null)
  const [today] = useState(() => new Date())
  const categories = useMemo(() => {
    const items = new Map(
      tree.categories
        .filter((item) => item.project === project.key)
        .map((item) => [item.id, item.name])
    )
    items.set('-', t('sessionTree.root', 'Project root'))
    return items
  }, [tree, project, t])
  const categoryChoices = useMemo(() => {
    const choices = new Map(categories)
    for (const item of tree.categories) {
      if (item.archived && item.project === project.key) {
        choices.set(
          item.id,
          t('sessionTree.archivedLabel', '{{name}} (archived)', { name: item.name })
        )
      }
    }
    return choices
  }, [categories, tree, project.key, t])
  const sessions = useMemo(() => {
    const ids = new Set(project.repoIds ?? [project.repo?.id])
    const time = threadDoneAt(records)
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const yesterday = new Date(day).setDate(day.getDate() - 1)
    const week = new Date(day).setDate(day.getDate() - 6)
    const month = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' })
    const stamp = new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
    return archived
      .filter((thread) => ids.has(thread.worktree.repoId))
      .map((thread) => {
        const id = tree.assignments[sessionKey(thread, records)]?.category ?? '-'
        const category = categories.has(id) ? id : '-'
        const title = threadRowTitle(thread, thread.worktree.displayName, t)
        const at = time(thread)
        const group =
          at >= day.getTime()
            ? t('sessionTree.today', 'Today')
            : at >= yesterday
              ? t('sessionTree.yesterday', 'Yesterday')
              : at >= week
                ? t('sessionTree.week', 'Last 7 days')
                : month.format(at)
        const branch = branchName(thread)
        const agent = formatAgentTypeLabel(thread.agentType)
        const meta = [categories.get(category), agent, branch].filter(Boolean).join(' · ')
        return {
          thread,
          title,
          category,
          agent,
          branch,
          at,
          group,
          meta,
          date: stamp.format(at),
          search: [title, meta].join(' ').toLocaleLowerCase()
        }
      })
      .sort((a, b) => b.at - a.at)
  }, [archived, tree, categories, records, project, locale, t, today])
  const archivedCategory = tree.categories.find(
    (item) => item.project === project.key && item.id === category && item.archived
  )
  const term = query.trim().toLocaleLowerCase()
  const search = useCompletedSearch(query, sessions, records)
  const filtered = sessions.filter(
    (item) =>
      (category === '*' || category === item.category) &&
      (agent === '*' || agent === item.agent) &&
      (branch === '*' || branch === item.branch) &&
      (period === '*' || period === item.group) &&
      (item.search.includes(term) || search.matches(item.thread))
  )
  const choices = (field: 'branch' | 'agent' | 'group') =>
    new Map(sessions.filter((item) => item[field]).map((item) => [item[field], item[field]]))
  const open = (thread: SidebarThread) => {
    show(null)
    ;(actions.view ?? actions.open)(thread)
  }
  useEffect(() => {
    const dismiss = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(
          '[data-unified-thread-list], [data-sidebar-header-actions], [data-workspace-shell-content]'
        ) &&
        !container.current?.contains(event.target) &&
        !event.target.closest('[role="menu"],[role="listbox"]')
      ) {
        show(null)
      }
    }
    document.addEventListener('click', dismiss, true)
    return () => document.removeEventListener('click', dismiss, true)
  }, [show])
  const target = document.querySelector('[data-app-page-column]') ?? document.body
  return createPortal(
    <section
      ref={container}
      aria-label={t('sessionTree.completed', 'Completed sessions')}
      className={
        target === document.body
          ? 'fixed inset-0 z-30 flex flex-col bg-background text-foreground'
          : 'absolute inset-0 z-30 flex flex-col bg-background text-foreground'
      }
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation()
          show(null)
        }
      }}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-4 px-5 py-6">
        <header className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('common.back', 'Back')}
            onClick={() => show(null)}
          >
            <ArrowLeft />
          </Button>
          <span className="min-w-0 truncate text-sm text-muted-foreground">{project.label}</span>
          <span className="text-muted-foreground">/</span>
          <h2 className="shrink-0 font-semibold">
            {t('sessionTree.completed', 'Completed sessions')}
          </h2>
          <span className="text-xs tabular-nums text-muted-foreground">{filtered.length}</span>
        </header>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            type="search"
            value={query}
            className="pl-9"
            placeholder={t('sessionTree.search', 'Search titles, categories, agents or branches')}
            onChange={(event) => {
              setQuery(event.target.value)
              setLimit(PAGE_SIZE)
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Filter
            label={t('sessionTree.categories', 'All categories')}
            choices={categoryChoices}
            value={category}
            change={setCategory}
          />
          {archivedCategory && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCategoryArchived(controls.treeKey, archivedCategory.id, false)}
            >
              <Undo2 />
              {t('sessionTree.restoreCategory', 'Reopen category')}
            </Button>
          )}
          <Filter
            label={t('sessionTree.agents', 'All agents')}
            choices={choices('agent')}
            value={agent}
            change={setAgent}
          />
          {sessions.some((item) => item.branch) && (
            <Filter
              label={t('sessionTree.branches', 'All branches')}
              choices={choices('branch')}
              value={branch}
              change={setBranch}
            />
          )}
          <Filter
            label={t('sessionTree.dates', 'All dates')}
            choices={choices('group')}
            value={period}
            change={setPeriod}
          />
        </div>
        <div
          className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto"
          key={JSON.stringify([category, agent, branch, period, query])}
        >
          {search.pending && (
            <p role="status" className="py-2 text-center text-xs text-muted-foreground">
              {t('sessionTree.searching', 'Searching conversation history…')}
            </p>
          )}
          {!filtered.length && !search.pending && (
            <div className="flex flex-col items-center gap-3 py-12 text-sm text-muted-foreground">
              <CheckCheck className="size-6" />
              {sessions.length
                ? t('sessionTree.noMatch', 'No matching sessions')
                : t('sessionTree.empty', 'Sessions you mark as done will appear here.')}
            </div>
          )}
          {filtered.slice(0, limit).map(({ thread, title, meta, date, group }, i) => (
            <div key={thread.paneKey}>
              {filtered[i - 1]?.group !== group && (
                <h3 className="sticky top-0 z-10 border-b bg-background py-2 text-xs font-medium text-muted-foreground">
                  {group}
                </h3>
              )}
              <UnifiedThreadMenu thread={thread} actions={{ ...actions, open }} archived>
                <div className="flex items-center gap-2 rounded-md pr-2 hover:bg-accent">
                  <button
                    type="button"
                    onClick={() => open(thread)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-3 text-left focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <ThreadAgentIcon thread={thread} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{meta}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {date}
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    title={t('sessionTree.restore', 'Restore to project')}
                    aria-label={t('sessionTree.restore', 'Restore to project')}
                    onClick={() => actions.restore(thread.paneKey)}
                  >
                    <Undo2 />
                  </Button>
                </div>
              </UnifiedThreadMenu>
            </div>
          ))}
          {filtered.length <= limit && search.more && (
            <Button
              className="my-2 w-full"
              variant="ghost"
              disabled={search.pending}
              onClick={search.more}
            >
              {t('sessionTree.more', 'Show more')}
            </Button>
          )}
          {filtered.length > limit && (
            <Button
              className="my-2 w-full"
              variant="ghost"
              onClick={() => setLimit(limit + PAGE_SIZE)}
            >
              {t('sessionTree.more', 'Show more')}
            </Button>
          )}
        </div>
      </div>
    </section>,
    target
  )
}
