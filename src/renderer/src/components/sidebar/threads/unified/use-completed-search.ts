import { useMemo } from 'react'
import { AI_VAULT_AGENTS } from '#shared/ai-vault/contracts/ai-vault-types'
import { getWorktreeExecutionHostId } from '#shared/execution-host/execution-host'
import { useAiVaultPanelSearch } from '@/components/right-sidebar/ai-vault/search/use-ai-vault-search'
import { resolveActiveProjectKey } from '@/components/right-sidebar/ai-vault/scope/ai-vault-project-key'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { SidebarThread } from '../thread-record'
import type { ThreadRecords } from './thread-sort'

// Search only the project's own host. Never fan a typed query out to other computers.
export function useCompletedSearch(
  query: string,
  sessions: readonly { thread: SidebarThread }[],
  records: ThreadRecords
) {
  const setups = useAppStoreKey('projectHostSetups')
  const hostScope = useMemo(() => {
    const hosts = new Set(
      sessions.map(({ thread }) =>
        getWorktreeExecutionHostId(thread.worktree, thread.repo ?? undefined)
      )
    )
    const first = sessions[0]?.thread
    if (!first || hosts.size !== 1) {
      return null
    }
    const setup = setups.find((item) => item.repoId === first.worktree.repoId)
    const key = resolveActiveProjectKey(
      first.repo,
      first.worktree,
      setup ? new Map([[first.worktree.repoId, setup]]) : new Map()
    )
    return key
      ? {
          host: getWorktreeExecutionHostId(first.worktree, first.repo ?? undefined),
          within: { kind: 'project' as const, projectKey: key }
        }
      : null
  }, [sessions, setups])
  const search = useAiVaultPanelSearch(
    hostScope ? query : '',
    AI_VAULT_AGENTS,
    hostScope?.within,
    hostScope?.host ?? 'local',
    { sort: 'relevance', submitted: false }
  )
  const hits = useMemo(() => {
    const keys = new Set<string>()
    if (search.answered && search.searching) {
      for (const hit of search.sessions) {
        const chat = hit.structuredSession
        if (chat) {
          keys.add(JSON.stringify([chat.workspaceId, chat.sessionId]))
        } else {
          keys.add(JSON.stringify([hit.agent, hit.sessionId]))
        }
      }
    }
    return keys
  }, [search.sessions, search.answered, search.searching])
  return {
    pending: search.loading,
    more:
      search.response?.kind === 'results' && search.response.page.hasMore ? search.loadMore : null,
    matches(thread: SidebarThread) {
      const row = records.get(thread.paneKey) ?? thread.saved
      return (
        row &&
        hits.has(JSON.stringify(row.chat ? [row.workspace, row.chat] : [row.agent, row.provider]))
      )
    }
  }
}
