import { useOriginalFolderProject } from '../folder-workspaces/use-original-folder-project'
import { useMemo } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { isFolderRepo } from '../../../../../shared/repository/repo-kind'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import { physicalWorkspaceOf } from '../../../../../shared/workspace/identity/person-workspace-key'
import { getVisibleRightSidebarActivityItems } from './right-sidebar-activity-visibility'
import { getDefaultRightSidebarActivityItems } from './right-sidebar-default-activity-items'
import {
  getPortsPanelOwnerKey,
  portsPanelHostForOwnerKey,
  portsPanelReachesRemoteHost
} from '../ports/ports-panel-host'
import { useShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import {
  selectRightSidebarOwnerWorktreeId,
  selectPendingCreationShown
} from '@/lib/workspace/creation/worktree-creation-surface'
import { useTranslate } from '@/i18n/use-translate'
import type { ActivityBarItem } from './activity-bar-buttons'
import { useBotForWorkspace, useBotGroupForWorkspace } from '@/lib/bots/workspaces/bot-workspace'
import { useFocusedChatWorkers } from '@/lib/focused-chat-workers'
import type { Bot } from '../../../../../shared/bot-types'
import { usePublishedBotsNeedsYou } from '../../bots/needs-you/bot-needs-you-published'
import { useBotGroupMembers } from '../../bots/groups/use-bot-group-members'
import { useCanViewTeammates } from '@/runtime/teammate-view/teammate-view-owner'

export type RightSidebarActivityItems = {
  visibleItems: ActivityBarItem[]
  activeFolderWorkspaceKey: string | null
  /** Bot pages and group homes lead with Home and arrange from the bot-page order. */
  showsHomeTab: boolean
  isGroupHome: boolean
  groupMembers: readonly Bot[]
}

/** Counts from the bot's reads (`useBotNow`), which only the loaded sidebar pays for. */
export type RightSidebarBotBadges = { needsYou: number; connectorsNeedingOwner: number }

const NO_BOT_BADGES: RightSidebarBotBadges = { needsYou: 0, connectorsNeedingOwner: 0 }

const OWNER_FIELDS = [
  'activeView',
  'activePendingCreationId',
  'pendingWorktreeCreations',
  'startPages',
  'activeWorktreeId'
] as const
const selectOwnerWorktreeId = (s: Pick<AppState, (typeof OWNER_FIELDS)[number]>): string | null =>
  selectPendingCreationShown(s) ? null : s.activeWorktreeId

/** The bot whose page the right sidebar shows; null while the sidebar is closed. */
export function useRightSidebarActivityBot(rightSidebarOpen: boolean): Bot | null {
  const ownerId = useAppStoreFields(OWNER_FIELDS, selectOwnerWorktreeId)
  const hostId = useAppStoreKey('activeWorkspaceExecutionHostId') ?? undefined
  return useBotForWorkspace(rightSidebarOpen ? ownerId : null, hostId)
}

export function useRightSidebarActivityItems({
  rightSidebarOpen,
  bot,
  botBadges = NO_BOT_BADGES
}: {
  rightSidebarOpen: boolean
  bot: Bot | null
  botBadges?: RightSidebarBotBadges
}): RightSidebarActivityItems {
  const t = useTranslate()
  const explorerShortcut = useShortcutLabel('sidebar.explorer.toggle')
  const sourceControlShortcut = useShortcutLabel('sidebar.sourceControl.toggle')
  const checksShortcut = useShortcutLabel('sidebar.checks.toggle')
  const portsShortcut = useShortcutLabel('sidebar.ports.toggle')
  const creatingWorktree = useAppStore(selectPendingCreationShown)
  const activeWorktreeId = useAppStore((s) =>
    rightSidebarOpen ? selectRightSidebarOwnerWorktreeId(s) : null
  )
  // Hide Git-only tabs for folder workspaces.
  const activeWorktree = useAppStore((s) =>
    activeWorktreeId ? (s.getKnownWorktreeById(activeWorktreeId) ?? null) : null
  )
  const activeRepo = useRepoById(activeWorktree?.repoId ?? null)
  const physicalActiveWorktreeId = activeWorktreeId ? physicalWorkspaceOf(activeWorktreeId) : null
  const activeWorkspaceScope = parseWorkspaceKey(physicalActiveWorktreeId ?? '')
  const isFolderWorkspace = activeWorkspaceScope?.type === 'folder'
  const hasMultiRepoGitMembers =
    Boolean(activeWorktree?.taskFolderRoot) &&
    (activeWorktree?.taskFolderMembers?.some((member) => member.kind === 'git') ?? false)
  const isFolder =
    isFolderWorkspace || (activeRepo ? isFolderRepo(activeRepo) && !hasMultiRepoGitMembers : false)
  const hasProjectOverview = !!useOriginalFolderProject(activeRepo, activeWorktree)
  const isBot = bot !== null
  const group = useBotGroupForWorkspace(isFolderWorkspace ? physicalActiveWorktreeId : null)
  const isGroupHome = group !== null
  const groupMembers = useBotGroupMembers(group)
  // A bot's first tab is Home: its badge counts Orca's asks and items in Needs you. A group's counts
  // its members' as their own tabs do, even while a plugin replaces Home.
  const groupNeedsYou = usePublishedBotsNeedsYou(groupMembers)
  const needsYou = isGroupHome ? groupNeedsYou : botBadges.needsYou
  const showsHomeTab = isBot || isGroupHome
  const showsPeopleTab = useCanViewTeammates(bot)
  const connectorsNeedingOwner = botBadges.connectorsNeedingOwner
  // Creation shows neither the prior chat's workers nor polls for them.
  const hasChatWorkers =
    useFocusedChatWorkers(rightSidebarOpen && !isBot && !creatingWorktree).workers.length > 0 &&
    !creatingWorktree
  // Why the owner: a managed server's workspace names its server, not an SSH connection.
  const hasRemoteHost = useAppStore((s) =>
    portsPanelReachesRemoteHost(
      portsPanelHostForOwnerKey(getPortsPanelOwnerKey(s, activeWorktreeId))
    )
  )
  // Why here: the checks tab announces this status, so a plugin tab's name is judged against it.

  // A bot's page labels every tab (labeledTab): Home, Connectors, Chats, Files.
  const activityItems = useMemo<ActivityBarItem[]>(() => {
    const builtInItems = getDefaultRightSidebarActivityItems({
      t,
      explorerShortcut,
      sourceControlShortcut,
      checksShortcut,
      portsShortcut,
      isBot,
      showsHomeTab,
      needsYou,
      connectorsNeedingOwner,
      showsPeopleTab
    })
    return builtInItems
  }, [
    checksShortcut,
    explorerShortcut,
    portsShortcut,
    sourceControlShortcut,
    isBot,
    showsHomeTab,
    needsYou,
    connectorsNeedingOwner,
    showsPeopleTab,
    t
  ])

  // Why after visibility: only tabs on screen together need names a screen reader can tell apart.
  const visibleItems = useMemo(
    () =>
      getVisibleRightSidebarActivityItems(activityItems, {
        hasProjectOverview,
        isFolder,
        isFolderWorkspace,
        hasRemoteHost,
        isBot,
        isGroupHome,
        hasChatWorkers
      }),
    [
      activityItems,
      hasProjectOverview,
      isFolder,
      isFolderWorkspace,
      hasRemoteHost,
      isBot,
      isGroupHome,
      hasChatWorkers
    ]
  )

  const activeFolderWorkspaceKey = isFolderWorkspace ? physicalActiveWorktreeId : null

  return {
    visibleItems,
    activeFolderWorkspaceKey,
    showsHomeTab,
    isGroupHome,
    groupMembers
  }
}
