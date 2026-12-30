import { useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { createNonSecureContextUuid } from '#shared/identifiers/non-secure-context-uuid'
import { chatPaneKeySessionId } from '#shared/agent-session/view/chat-pane-address'
import { translate } from '@/i18n/i18n'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { SidebarThread } from '../thread-record'
import type { ThreadRecords } from './thread-sort'

export type Category = { id: string; name: string; project: string; archived?: boolean }
export type Assignment = { category?: string; pinned?: boolean }
export type SessionTree = {
  categories: Category[]
  assignments: Record<string, Assignment>
}

const empty: SessionTree = { categories: [], assignments: {} }
const prefix = 'hacl:session-tree:v1:'
const cache = new Map<string, SessionTree>()
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const changed = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(prefix)) {
      cache.clear()
      notify()
    }
  }
  window.addEventListener('storage', changed)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', changed)
  }
}

function read(key: string): SessionTree {
  const known = cache.get(key)
  if (known) {
    return known
  }
  try {
    const raw = localStorage.getItem(key)
    const value = raw && JSON.parse(raw)
    if (value && Array.isArray(value.categories) && value.assignments) {
      cache.set(key, value)
      return value
    }
  } catch {
    return empty
  }
  cache.set(key, empty)
  return empty
}

export function useSessionTree() {
  const profile = useAppStoreKey('activeOrcaProfileId')
  const key = prefix + (profile ?? 'default')
  const tree = useSyncExternalStore(subscribe, () => read(key))
  return { tree, key }
}

function edit(key: string, change: (previous: SessionTree) => SessionTree) {
  const next = change(read(key))
  try {
    localStorage.setItem(key, JSON.stringify(next))
    cache.set(key, next)
    notify()
    return true
  } catch {
    toast.error(translate('sessionTree.saveError', 'Could not save session categories.'))
    return false
  }
}

export function saveCategory(
  key: string,
  project: string,
  name: string,
  id?: string,
  session?: string
) {
  return edit(key, (tree) => {
    const existing = tree.categories.find(
      (item) => item.project === project && (id ? item.id === id : item.name === name)
    )
    const category = existing?.id ?? createNonSecureContextUuid()
    return {
      assignments: session
        ? { ...tree.assignments, [session]: { ...tree.assignments[session], category } }
        : tree.assignments,
      categories: existing
        ? tree.categories.map((item) =>
            item === existing ? { ...item, name, archived: false } : item
          )
        : [...tree.categories, { id: category, name, project }]
    }
  })
}

export function setCategoryArchived(key: string, id: string, archived: boolean) {
  return edit(key, (tree) => ({
    ...tree,
    categories: tree.categories.map((item) => (item.id === id ? { ...item, archived } : item))
  }))
}

export function shiftCategory(key: string, category: Category, other: Category | undefined) {
  edit(key, (tree) => {
    const categories = [...tree.categories]
    const a = categories.findIndex((item) => item.id === category.id)
    const b = categories.findIndex((item) => item.id === other?.id)
    if (a === -1 || b === -1) {
      return tree
    }
    ;[categories[a], categories[b]] = [categories[b], categories[a]]
    return { ...tree, categories }
  })
}

export function deleteCategory(key: string, id: string) {
  return edit(key, (tree) => {
    const assignments = { ...tree.assignments }
    for (const [session, value] of Object.entries(assignments)) {
      if (value.category !== id) {
        continue
      }
      if (value.pinned) {
        assignments[session] = { pinned: true }
      } else {
        delete assignments[session]
      }
    }
    return { categories: tree.categories.filter((item) => item.id !== id), assignments }
  })
}

export function assignSession(key: string, session: string, patch: Assignment) {
  edit(key, (tree) => {
    if (patch.category && !tree.categories.some((item) => item.id === patch.category)) {
      return tree
    }
    const assignments = { ...tree.assignments }
    const next = { ...assignments[session], ...patch }
    if (next.pinned || next.category) {
      assignments[session] = next
    } else {
      delete assignments[session]
    }
    return { ...tree, assignments }
  })
}

export function sessionKey(thread: SidebarThread, records: ThreadRecords): string {
  const row = records.get(thread.paneKey) ?? thread.saved
  const chat = row?.chat ?? chatPaneKeySessionId(thread.paneKey)
  const host = row?.host ?? thread.worktree.hostId ?? 'local'
  return chat
    ? JSON.stringify([host, 'chat', chat])
    : (row?.key ?? JSON.stringify([host, thread.worktree.id, thread.paneKey]))
}

export function branchName(thread: SidebarThread) {
  return thread.repo?.kind === 'folder'
    ? ''
    : (thread.worktree.branch?.replace(/^refs\/heads\//, '') ?? '')
}

export function assignNewChat(
  profile: string | null,
  hostId: string,
  sessionId: string,
  category: string
) {
  assignSession(prefix + (profile ?? 'default'), JSON.stringify([hostId, 'chat', sessionId]), {
    category
  })
}
