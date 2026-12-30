import { toast } from 'sonner'
import type { Translate } from '@/i18n/use-translate'
import type { SavedThread, SidebarThread, useThreadHistory } from '../thread-history'
import type { AgentStatusProjection } from '@/store/slices/agent-status/projection/agent-status-projection'

/** A question counts as running, and so do agents this one started. */
export function isThreadRunning(
  projection: Pick<AgentStatusProjection, 'row' | 'display'>,
  paneKey: string,
  visit?: (key: string) => void
): boolean {
  visit?.(paneKey)
  const root = projection.row(paneKey)?.state
  if (root === 'working' || root === 'blocked' || root === 'waiting') {
    return true
  }
  const children = projection.display.children(paneKey).keys
  if (children.length === 0) {
    return false
  }
  const seen = new Set([paneKey])
  const pending = [...children]
  for (let key = pending.pop(); key !== undefined; key = pending.pop()) {
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    visit?.(key)
    const state = projection.row(key)?.state
    if (state === 'working' || state === 'blocked' || state === 'waiting') {
      return true
    }
    pending.push(...projection.display.children(key).keys)
  }
  return false
}

export async function archiveThreads(
  paneKeys: readonly string[],
  {
    history,
    isRunning,
    t,
    failed,
    pendingUndoKeys,
    finish
  }: {
    history: Pick<
      ReturnType<typeof useThreadHistory>,
      'records' | 'canEdit' | 'setDone' | 'threads' | 'doneThreads'
    >
    isRunning: (key: string) => boolean
    t: Translate
    failed: () => boolean
    pendingUndoKeys: Set<string>
    finish: (paneKey: string, record: SavedThread, thread?: SidebarThread) => Promise<void>
  }
) {
  if (paneKeys.some((paneKey) => isRunning(paneKey))) {
    toast.error(
      paneKeys.length > 1
        ? t(
            'sessionTree.busy',
            'A session is running or waiting for a reply. Finish it before archiving this category.'
          )
        : t('threads.archiveRunning', 'This thread is running. Stop it or answer it first.')
    )
    return false
  }
  const entries = new Map<string, SavedThread>()
  for (const paneKey of paneKeys) {
    const record = history.records.get(paneKey)
    if (
      !record ||
      record.pendingClose ||
      !history.canEdit(record.key) ||
      paneKey.startsWith('launch-')
    ) {
      return failed()
    }
    entries.set(paneKey, record)
  }
  const open = new Map(
    [...history.threads, ...history.doneThreads].map((row) => [row.paneKey, row])
  )
  for (const record of entries.values()) {
    pendingUndoKeys.delete(record.key)
  }
  try {
    await history.setDone(paneKeys, true)
  } catch {
    return failed()
  }

  for (const [paneKey, record] of entries) {
    await finish(paneKey, record, open.get(paneKey))
  }
  return true
}
