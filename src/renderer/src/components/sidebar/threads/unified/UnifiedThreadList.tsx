import { memo, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react'
import { CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { appStoreActions } from '@/store/actions'
import { assignSession, sessionKey } from './session-tree'
import {
  ArchiveCategoryDialog,
  CategoryDialog,
  CategoryHeader,
  SessionMenuItems,
  type TreePanel
} from './SessionCategories'
import { CompletedSessions } from './CompletedSessions'
import { createPortal } from 'react-dom'
import { VirtualizedList } from '@/components/ui/virtualized-list'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { openHeaderCreateComposer } from '@/lib/workspace/creation/header-create-workspace-target'
import { selectWorktreeCreationSurfaceShown } from '@/lib/workspace/creation/worktree-creation-surface'
import { useShallow } from '@/store/shallow'
import {
  useAppStoreFields,
  useAppStoreFieldsWhen,
  useAppStoreKey
} from '@/store/use-app-store-keys'
import {
  AppStateViewContext,
  createPausedAppStateView,
  type AppStateView
} from '@/store/retained-views/app-state-view'
import { selectWorkspaceListOpen } from '@/components/app-rail/app-rail-layout'
import { unifiedSidebarView, type UnifiedSidebarView } from '#shared/settings/unified-sidebar-view'
import {
  handleOpenRepoSettings,
  handleOpenWorktreeVisibility,
  handleRemoveProject
} from '../../worktree-list/rows/project-header-commands'
import { ProjectsCollapseAllButton } from '../../worktree-list/controls/ProjectsCollapseAllButton'
import { getWorktreeCardSurfaceInset } from '../../worktree-list/rows/indentation'
import { PendingWorktreeRow } from '../../worktree-list/rows/PendingWorktreeRow'
import HiddenProjectsSection from '../../hidden-projects/HiddenProjectsSection'
import { SidebarWorktreeListDialogs } from '../../worktree-list/rows/ProjectGroupDialogs'
import { useProjectGroupDialogs } from '../../worktree-list/rows/use-project-group-dialogs'
import { useRepoHeaderProjectActions } from '../../worktree-list/viewport/use-repo-header-project-actions'
import { SidebarLoadingStatus } from '../../SidebarLoadingStatus'
import { ThreadListMotion } from './ThreadListMotion'
import { UnifiedThreadGroupHeader } from './UnifiedThreadGroupHeader'
import { UnifiedThreadRow } from './UnifiedThreadRow'
import { ThreadListMoreLine, ThreadListWorkspaceRow } from './UnifiedThreadListLines'
import {
  splitDoneRows,
  workspaceRowKey,
  type ThreadListHeader,
  type ThreadListRow
} from './unified-thread-rows'
import { useUnifiedThreadActions, type UnifiedThreadActions } from './unified-threads-store'
import { threadTitleWraps, useListedThreads } from './use-listed-threads'
import { useThreadListCollapse } from './use-thread-list-collapse'
import { useThreadListReveal } from './use-thread-list-reveal'
import { useThreadListRows } from './use-thread-list-rows'
import { useThreadFocus, useThreadListShortcuts } from './use-thread-list-shortcuts'
import { useVisibleThreadReviews } from './use-visible-thread-reviews'

const HEADING_HEIGHT_PX = 30
const LINE_HEIGHT_PX = {
  completed: 32,
  gap: 8,
  more: 28,
  pending: 54,
  header: HEADING_HEIGHT_PX,
  workspace: HEADING_HEIGHT_PX
}
const SCROLLER_CLASS_NAME =
  'worktree-sidebar-scrollbar min-h-0 overflow-x-hidden overflow-y-auto pl-1'
const rowKey = (row: ThreadListRow) => row.key
const noInboxActions = new Map<string, never>()
const nothing = () => {}

export default function UnifiedThreadList({
  visible = true,
  collapseTarget,
  onRevealReady
}: {
  /** Where the section's heading takes the collapse-all button. */
  collapseTarget?: HTMLElement | null
  visible?: boolean
  onRevealReady?: () => void
}): React.JSX.Element | null {
  const [paused] = useState(createPausedAppStateView)
  // Keep scroll and dialogs mounted. A reveal must still be able to unfold Projects.
  const revealing = useAppStoreFieldsWhen(
    !visible,
    ['pendingRevealWorktree', 'pendingRevealSidebarRow'],
    (state) => Boolean(state.pendingRevealWorktree || state.pendingRevealSidebarRow),
    false
  )
  const listOpen = useAppStoreFields(
    ['activeView', 'appRailIntroStage', 'settings', 'sidebarOpen'],
    selectWorkspaceListOpen
  )
  const actions = useUnifiedThreadActions()
  const view = useAppStoreKey('settings', useShallow(unifiedSidebarView))
  const drawn = visible || revealing
  return actions && view ? (
    // Folded, the list still answers "Reveal current" and the number keys, so only its rows pause.
    <AppStateViewContext.Provider value={drawn || listOpen ? null : paused}>
      <Threads
        actions={actions}
        visible={visible}
        rowsView={drawn ? null : paused}
        view={view}
        collapseTarget={collapseTarget}
        onRevealReady={onRevealReady}
      />
    </AppStateViewContext.Provider>
  ) : (
    <SidebarLoadingStatus section="workspaces" />
  )
}

/** Hidden rows keep their last drawing. */
const DrawnRows = memo(
  function DrawnRows({ view, children }: { view: AppStateView | null; children: ReactNode }) {
    return <AppStateViewContext.Provider value={view}>{children}</AppStateViewContext.Provider>
  },
  (previous, next) => next.view !== null && previous.view === next.view
)

const rowHeightPx = (row: ThreadListRow, projectLine: 'all' | 'archived' | 'none'): number => {
  if (row.kind !== 'thread') {
    return LINE_HEIGHT_PX[row.kind]
  }
  if (row.project) {
    return 32
  }
  const above = projectLine === 'all' || (projectLine === 'archived' && row.archived)
  return (above ? 84 : 60) + (threadTitleWraps(row.thread, above) ? 20 : 0)
}
const flatRowHeightPx = (row: ThreadListRow): number => rowHeightPx(row, 'all')
const groupedRowHeightPx = (row: ThreadListRow): number => rowHeightPx(row, 'archived')
const unnamedRowHeightPx = (row: ThreadListRow): number => rowHeightPx(row, 'none')

// oxlint-disable-next-line max-lines-per-function -- one virtualized list whose rows, reveal and shortcuts share an order.
function Threads({
  visible,
  rowsView,
  actions,
  view,
  collapseTarget,
  onRevealReady
}: ComponentProps<typeof UnifiedThreadList> & {
  rowsView: AppStateView | null
  actions: UnifiedThreadActions
  view: UnifiedSidebarView
}): React.JSX.Element {
  const t = useTranslate()
  const byProject = view.threadGroupBy === 'repo'
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const [doneScroller, setDoneScroller] = useState<HTMLDivElement | null>(null)
  const list = useListedThreads(view.threadGroupBy, view.projectName)
  const { repos, projectGroups, repoMap, repoOf, namesHomeHosts, currentWorkspace } = list
  const { rows, build, folded, frontKey, toggleMore, tree, treeKey } = useThreadListRows(list, view)
  const [panel, show] = useState<TreePanel | null>(null)
  const controls = { tree, treeKey, show }
  const projects = useMemo(
    () =>
      new Map(
        rows
          .filter((row) => row.kind === 'header' && !row.category)
          .map((row) => [row.key, row as ThreadListHeader])
      ),
    [rows]
  )
  const [drag, setDrag] = useState<{ project: string; session: string } | null>(null)
  const activeView = useAppStoreKey('activeView')
  useEffect(() => {
    show(null)
  }, [treeKey, activeView, view.threadGroupBy, visible])
  const drop = (project: string, category?: string) => ({
    onDragOver: (event: React.DragEvent) => {
      if (drag?.project === project) {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }
    },
    onDrop: (event: React.DragEvent) => {
      if (!drag || drag.project !== project) {
        return
      }
      event.preventDefault()
      assignSession(treeKey, drag.session, { category })
      if (category && folded.has(`threads:category:${category}`)) {
        appStoreActions.toggleCollapsedGroup(`threads:category:${category}`)
      }
      setDrag(null)
    }
  })
  const { listed, done } = useMemo(() => splitDoneRows(rows), [rows])
  const doneHeading = done[0]
  const doneThreads = useMemo(() => done.slice(1), [done])
  const settings = useAppStoreKey(
    'settings',
    useShallow((value) => ({
      worktreeVisibilityDefaults: value?.worktreeVisibilityDefaults
    }))
  )
  const groupDialogs = useProjectGroupDialogs({ repos, repoMap, projectGroups })
  const projectActions = useRepoHeaderProjectActions(
    {
      handleOpenRepoSettings,
      handleOpenWorktreeVisibility,
      handleCreateGroupFromRepo: groupDialogs.handleCreateGroupFromRepo,
      handleMoveProjectToGroup: groupDialogs.handleMoveProjectToGroup,
      handleRemoveProjectFromGroup: groupDialogs.handleRemoveProjectFromGroup,
      handleRemoveProject,
      handleCreateForRepo: (repo, options) =>
        openHeaderCreateComposer(repo, { ...options, startsWorkspace: false })
    },
    settings
  )
  const headings = useMemo(
    () =>
      new Set(listed.flatMap((row) => (row.kind === 'header' && row.depth === 0 ? [row.key] : []))),
    [listed]
  )
  const collapse = useThreadListCollapse(rows, build)
  const { revealedKey, mountedKey } = useThreadListReveal({
    build,
    groupBy: view.threadGroupBy,
    folded,
    frontKey,
    scroller,
    doneScroller,
    list
  })
  // Only a list that is listening may take a reveal asked for before it loaded.
  useEffect(() => onRevealReady?.(), [onRevealReady])
  // The start page or a workspace being created takes the mark from the row behind it.
  const startCoversWorkspace = useAppStoreFields(
    ['activeView', 'activePendingCreationId', 'pendingWorktreeCreations', 'startPages'],
    selectWorktreeCreationSurfaceShown
  )
  const marksCurrent =
    useAppStoreKey('activeView', (activeView) => activeView === 'terminal') && !startCoversWorkspace
  const steppable = useMemo(
    () =>
      rows.flatMap((row) =>
        row.kind === 'thread' && !row.archived && !row.thread.saved ? [row.thread] : []
      ),
    [rows]
  )
  useThreadListShortcuts({
    scroller,
    threads: steppable,
    selectedKey: frontKey,
    open: actions.open
  })
  const rowActions = useThreadFocus(rows, actions)
  // Lanes need each review's state even when the rows do not show it.
  const byReview = view.threadGroupBy === 'pr-status'
  useVisibleThreadReviews(
    scroller,
    doneScroller,
    visible && (view.reviews || byReview) ? rows : null
  )
  const renderLine = (row: Exclude<ThreadListRow, ThreadListHeader>): React.ReactNode => {
    switch (row.kind) {
      case 'completed':
        return (
          <div className="h-8 pl-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-full justify-start gap-2 px-2.5 text-xs text-muted-foreground hover:bg-sidebar-accent"
              data-thread-target=""
              onClick={() => show({ kind: 'completed', project: row.project })}
            >
              <CheckCheck className="size-3.5" />
              {t('threads.done', 'Done')}
              <span className="ml-auto tabular-nums text-2xs">{row.count}</span>
            </Button>
          </div>
        )
      case 'gap':
        return <div className="h-2" />
      case 'more':
        return <ThreadListMoreLine row={row} onToggle={() => toggleMore(row.key)} />
      case 'pending':
        return (
          <div className={cn('pb-1', view.threadGroupBy !== 'none' && 'pl-2.5')}>
            <PendingWorktreeRow
              creationId={row.creationId}
              repoName={repoMap.get(row.repoId)?.displayName ?? null}
            />
          </div>
        )
      case 'workspace':
        return (
          <ThreadListWorkspaceRow
            worktree={row.worktree}
            repo={repoOf(row.worktree)}
            namesHomeHosts={namesHomeHosts}
            selected={marksCurrent}
            revealed={row.key === revealedKey}
            ungrouped={!byProject}
          />
        )
      case 'thread': {
        const project = row.project && projects.get(row.project)
        const session = sessionKey(row.thread, list.records)
        return (
          <UnifiedThreadRow
            organization={
              project && !row.thread.plainTerminal ? (
                <SessionMenuItems session={session} project={project} controls={controls} />
              ) : undefined
            }
            pinned={tree.assignments[session]?.pinned}
            thread={row.thread}
            archived={row.archived}
            namesHomeHosts={namesHomeHosts}
            actions={rowActions}
            selected={row.key === frontKey && marksCurrent}
            revealed={row.key === revealedKey}
            view={view}
          />
        )
      }
    }
  }
  const renderRow = (row: ThreadListRow): React.ReactNode =>
    row.kind === 'header' ? (
      <div
        key={row.key}
        {...drop(row.category?.project ?? row.key, row.category?.id)}
        className={cn(
          row.depth === 0 && 'sticky top-0 z-20',
          drag?.project === (row.category?.project ?? row.key) &&
            'rounded-md ring-1 ring-inset ring-worktree-sidebar-ring'
        )}
      >
        {row.category && projects.has(row.category.project) ? (
          <CategoryHeader
            row={row}
            category={row.category}
            controls={controls}
            project={projects.get(row.category.project)!}
          />
        ) : (
          <UnifiedThreadGroupHeader
            controls={controls}
            row={row}
            projectGroups={projectGroups}
            projectActions={projectActions}
            groupDialogs={groupDialogs}
            onToggleAll={collapse.toggle}
          />
        )}
      </div>
    ) : (
      <div
        key={row.key}
        draggable={row.kind === 'thread' && !!row.project && !row.thread.plainTerminal}
        onDragStart={(event) => {
          if (row.kind !== 'thread' || !row.project) {
            return
          }
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('application/x-hacl-session', 'move')
          setDrag({ project: row.project, session: sessionKey(row.thread, list.records) })
        }}
        onDragEnd={() => setDrag(null)}
        data-thread-list-row={row.key}
        data-review-worktree={
          byReview && row.kind === 'thread' ? row.thread.worktree.id : undefined
        }
        style={{
          paddingLeft: getWorktreeCardSurfaceInset({ isGrouped: true, groupDepth: row.depth })
        }}
      >
        {renderLine(row)}
      </div>
    )
  const renderRows = (
    shown: readonly ThreadListRow[],
    scrollElement: HTMLDivElement | null
  ): React.ReactNode => (
    <VirtualizedList
      rows={shown}
      getRowKey={rowKey}
      activeRowKey={
        mountedKey ?? frontKey ?? (currentWorkspace && workspaceRowKey(currentWorkspace))
      }
      revealActiveRowOnKeyChangeOnly
      scrollElement={scrollElement}
      estimateRowHeightPx={
        !view.projectName ? unnamedRowHeightPx : byProject ? groupedRowHeightPx : flatRowHeightPx
      }
      stickyRowKeys={headings}
      stickyRowHeightPx={HEADING_HEIGHT_PX}
      renderRow={renderRow}
    />
  )
  return (
    <>
      {collapseTarget && collapse.toggle
        ? createPortal(
            <ProjectsCollapseAllButton
              allCollapsed={collapse.allCollapsed}
              onToggle={collapse.toggle}
            />,
            collapseTarget
          )
        : null}
      <SidebarWorktreeListDialogs
        dialogs={groupDialogs}
        repos={repos}
        suppressExternalWorktreeInboxRepoKey={null}
        setSuppressExternalWorktreeInboxRepoKey={nothing}
        newExternalWorktreeInboxActionState={noInboxActions}
        onConfirmSuppressExternalWorktreeInbox={nothing}
        onOpenWorktreeVisibility={handleOpenWorktreeVisibility}
      />
      {panel?.kind === 'archive' && (
        <ArchiveCategoryDialog category={panel.category} controls={controls} actions={actions} />
      )}
      {panel?.kind === 'category' && <CategoryDialog panel={panel} controls={controls} />}
      {panel?.kind === 'completed' && visible && (
        <CompletedSessions
          key={panel.project.key + (panel.category?.id ?? '')}
          panel={panel}
          controls={controls}
          actions={actions}
          records={list.records}
          archived={list.archived}
        />
      )}
      <DrawnRows view={rowsView}>
        <div
          ref={setScroller}
          data-unified-thread-list=""
          // A row focused by key stops under the pinned heading.
          className={cn(SCROLLER_CLASS_NAME, 'flex-1 scroll-pt-7.5 pb-2')}
        >
          <ThreadListMotion
            scroller={scroller}
            rows={listed}
            active={list.active}
            archived={list.archived}
          >
            {rows.length === 0 ? (
              <p className="px-4 py-6 text-center text-[11px] text-muted-foreground">
                {t('threads.none', 'No threads yet. Start an agent in a workspace to see it here.')}
              </p>
            ) : null}
            {renderRows(listed, scroller)}
          </ThreadListMotion>
          <HiddenProjectsSection />
        </div>
        {doneHeading ? (
          <div
            data-thread-list-done=""
            className="flex max-h-1/2 shrink-0 flex-col border-t border-worktree-sidebar-section-divider pt-1"
          >
            <div className="shrink-0 pl-1">{renderRow(doneHeading)}</div>
            <div
              ref={setDoneScroller}
              className={cn(SCROLLER_CLASS_NAME, doneThreads.length > 0 && 'pb-2')}
            >
              <ThreadListMotion
                scroller={doneScroller}
                rows={done}
                active={list.active}
                archived={list.archived}
              >
                {renderRows(doneThreads, doneScroller)}
              </ThreadListMotion>
            </div>
          </div>
        ) : null}
      </DrawnRows>
    </>
  )
}
