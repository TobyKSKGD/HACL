import { useAppViewExternalStore } from '@/store/retained-views/app-state-view'
import { useCallback, useMemo, useState } from 'react'
import { cn } from '@/lib/class-names'
import { useShallow } from '@/store/shallow'
import type { UnifiedSidebarView } from '#shared/settings/unified-sidebar-view'
import type { SidebarThread } from '../thread-record'
import { OpenThreadMenuItems } from './OpenThreadMenuItems'
import { RowDoneButton } from './RowDoneButton'
import { useThreadRunning } from './use-thread-running'
import { threadCornerMark } from './thread-mark'
import { useThreadRowFacts } from './thread-row-facts'
import { threadRowPlaces } from './thread-row-places'
import { ThreadRowFrame } from './ThreadRowFrame'
import { ThreadRowLines } from './ThreadRowLines'
import { ThreadHoverCard } from './ThreadHoverCard'
import { branchName } from './session-tree'
import { ThreadMarkGlyph } from './ThreadMarkGlyph'
import { Pin } from 'lucide-react'
import { ThreadAgentIcon, ThreadRowMarks } from './ThreadRowMarks'
import { ThreadMarkState } from './ThreadRowState'
import { ThreadMarkSwap } from './ThreadMarkSwap'
import { ThreadRowTime } from './ThreadRowTime'
import { UnifiedThreadMenu } from './UnifiedThreadMenu'
import {
  currentThread,
  inWorkspaceOf,
  subscribeThreadRow,
  useUnifiedThreads,
  type UnifiedThreads,
  type UnifiedThreadActions
} from './unified-threads-store'

/** One thread in the thread list. */
export function UnifiedThreadRow({
  thread: listed,
  archived,
  namesHomeHosts,
  actions,
  selected,
  revealed,
  organization,
  pinned,
  view
}: {
  thread: SidebarThread
  archived: boolean
  namesHomeHosts: boolean
  actions: UnifiedThreadActions
  pinned?: boolean
  organization?: React.ReactNode
  selected: boolean
  revealed: boolean
  view: UnifiedSidebarView
}): React.JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false)
  const selectRow = useShallow((state: UnifiedThreads) => ({
    thread: archived ? state.present(listed) : currentThread(state, listed),
    projection: state.projection,
    recorded: state.threadPanes.has(listed.paneKey),
    hasRecord: state.records.get(listed.paneKey) !== undefined,
    pendingClose: Boolean(state.records.get(listed.paneKey)?.pendingClose)
  }))
  const paneKey = listed.paneKey
  const subscribe = useCallback(
    (notify: () => void) => subscribeThreadRow(paneKey, notify),
    [paneKey]
  )
  const { thread, projection, recorded, hasRecord, pendingClose } = useAppViewExternalStore(
    subscribe,
    () => selectRow(useUnifiedThreads.getState())
  )
  const running = useThreadRunning(
    recorded && !archived && !pendingClose && !thread.waitingWorkers ? projection : null,
    thread.paneKey
  )
  // It opens through its tab's own host, wherever it is listed.
  const shown = useMemo(() => inWorkspaceOf(thread, listed), [thread, listed])
  const facts = useThreadRowFacts(shown, archived, namesHomeHosts)
  const isThread = archived || recorded || thread.saved !== undefined
  // An agent that never reported a status can be deleted, but not marked done.
  const removable = isThread || hasRecord
  const canChangeDone =
    isThread && !pendingClose && (archived || (!running && !thread.waitingWorkers))
  // Busy, or read with nothing new: only what is news or wants an answer stands out.
  const settled =
    !facts.mark ||
    facts.mark === 'working' ||
    facts.mark === 'monitoring' ||
    facts.mark === 'interrupted'
  const receded = !selected && !menuOpen && !thread.unread && (settled || thread.saved || archived)
  const recedingBusy =
    !selected &&
    !menuOpen &&
    !archived &&
    !thread.unread &&
    (facts.mark === 'working' || facts.mark === 'monitoring')
  const namesProject = archived || view.threadGroupBy !== 'repo'
  const news = thread.unread ? 'unread' : undefined
  const mark = archived ? undefined : view.status ? threadCornerMark(thread, facts.mark) : news
  // Without statuses, unread is the only mark, and it does not stand in for the time.
  const state = (
    <ThreadMarkSwap mark={mark}>
      {view.timestamp && !(mark && view.status) ? (
        <ThreadRowTime at={thread.latestTimestamp} layout="corner" />
      ) : null}
      {mark ? <ThreadMarkState mark={mark} /> : null}
    </ThreadMarkSwap>
  )
  const branch = view.workspaceName && branchName(shown)
  const row = organization ? (
    <div className="pl-2 pb-1">
      <ThreadRowFrame
        layout="compact"
        label={branch ? [facts.label, branch].join(', ') : facts.label}
        selected={selected}
        revealed={revealed}
        lit={menuOpen}
        onOpen={() => actions.open(thread)}
        lead={view.agentIcon ? <ThreadAgentIcon thread={shown} /> : undefined}
      >
        <div className="flex h-6.5 min-w-0 items-center gap-1.5 text-[13px]">
          <span
            className={cn(
              'truncate',
              thread.unread && 'font-semibold',
              receded && 'text-foreground/85'
            )}
          >
            {facts.title}
          </span>
          {branch && (
            <span className="flex max-w-[36%] min-w-0 shrink-0 text-2xs text-muted-foreground">
              (
              <span className="truncate" dir="rtl">
                <bdi>{branch}</bdi>
              </span>
              )
            </span>
          )}
          {pinned && <Pin className="size-3 shrink-0 text-muted-foreground" />}
          <span className="ml-auto flex shrink-0 items-center">
            {mark ? <ThreadMarkGlyph mark={mark} quiet /> : null}
          </span>
        </div>
      </ThreadRowFrame>
    </div>
  ) : (
    <div
      className={cn(
        'pb-1',
        // Under a heading, the card starts at its icon's left edge; Done has no icon, so the words align.
        archived ? 'pl-0.5' : view.threadGroupBy !== 'none' && 'pl-2.5'
      )}
    >
      <ThreadRowFrame
        layout="detailed"
        label={facts.label}
        selected={selected}
        revealed={revealed}
        dimmed={recedingBusy}
        lit={menuOpen}
        onOpen={() => actions.open(thread)}
      >
        <ThreadRowLines
          title={facts.title}
          titleClassName={cn(
            // Colour alone: a change of weight would wrap the title anew; hover and focus match selection.
            receded &&
              'text-foreground/85 can-hover:group-hover/compact-agent-row:text-foreground group-has-[:focus-visible]/compact-agent-row:text-foreground group-data-[state=open]/thread-hover:text-foreground'
          )}
          {...threadRowPlaces({ ...facts, thread: shown, namesProject, view })}
          marks={<ThreadRowMarks thread={shown} view={view} />}
          corner={
            <span className="flex h-5 min-w-0 items-center">
              {canChangeDone ? (
                <RowDoneButton
                  archived={archived}
                  onArchive={() =>
                    archived ? actions.restore(thread.paneKey) : actions.archive(thread.paneKey)
                  }
                  time={state}
                  hoverOnly
                />
              ) : (
                state
              )}
            </span>
          }
        />
      </ThreadRowFrame>
    </div>
  )
  return (
    <ThreadHoverCard
      thread={shown}
      facts={
        organization && branch
          ? {
              ...facts,
              workspace: [...new Set([facts.workspace, branch])].filter(Boolean).join(' · ')
            }
          : facts
      }
      suppressed={menuOpen}
    >
      {/* Around the menu, so a right-click in the card does not open the row's. */}
      <div data-thread-hover-trigger="" className="group/thread-hover">
        {removable || thread.waitingWorkers || organization ? (
          <UnifiedThreadMenu
            thread={thread}
            actions={actions}
            organization={organization}
            archived={archived}
            canChangeDone={canChangeDone}
            removable={removable}
            onOpenChange={setMenuOpen}
            openThreadItems={
              thread.saved
                ? undefined
                : (close) => <OpenThreadMenuItems thread={thread} onClose={close} />
            }
          >
            {row}
          </UnifiedThreadMenu>
        ) : (
          row
        )}
      </div>
    </ThreadHoverCard>
  )
}
