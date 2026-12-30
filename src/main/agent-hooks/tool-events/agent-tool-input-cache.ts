const PENDING_TOOL_INPUT_TTL_MS = 30 * 60_000

type PendingToolInput = { paneKey: string; input: unknown; bytes: number; recordedAt: number }

const pendingToolInputs = new Map<string, PendingToolInput>()
const pendingKeysByPane = new Map<string, Set<string>>()
let pendingToolInputBytes = 0

function pendingToolInputKey(paneKey: string, callId: string): string {
  return `${paneKey}\0${callId}`
}

/** Drops cached Pi-family tool inputs when a pane closes, resets, or the hook server stops. */
export function clearAgentToolCallInputs(paneKey?: string): void {
  if (pendingToolInputs.size === 0) {
    return
  }
  if (paneKey === undefined) {
    pendingToolInputs.clear()
    pendingKeysByPane.clear()
    pendingToolInputBytes = 0
    return
  }
  const keys = pendingKeysByPane.get(paneKey)
  if (!keys) {
    return
  }
  for (const key of keys) {
    const entry = pendingToolInputs.get(key)
    if (entry) {
      pendingToolInputBytes = Math.max(0, pendingToolInputBytes - entry.bytes)
      pendingToolInputs.delete(key)
    }
  }
  pendingKeysByPane.delete(paneKey)
}

/** Keeps pending tool-input correlation attached when a pane's key is aliased to a new owner. */
export function moveAgentToolCallInputs(fromPaneKey: string, toPaneKey: string): void {
  if (fromPaneKey === toPaneKey || pendingToolInputs.size === 0) {
    return
  }
  const keys = pendingKeysByPane.get(fromPaneKey)
  if (!keys) {
    return
  }
  const now = Date.now()
  const prefix = `${fromPaneKey}\0`
  const moved: { callId: string; entry: PendingToolInput }[] = []
  for (const key of keys) {
    const entry = pendingToolInputs.get(key)
    if (entry) {
      pendingToolInputBytes = Math.max(0, pendingToolInputBytes - entry.bytes)
      pendingToolInputs.delete(key)
    }
    if (entry && key.startsWith(prefix) && now - entry.recordedAt <= PENDING_TOOL_INPUT_TTL_MS) {
      moved.push({ callId: key.slice(prefix.length), entry })
    }
  }
  pendingKeysByPane.delete(fromPaneKey)
  if (moved.length === 0) {
    return
  }
  let targetKeys = pendingKeysByPane.get(toPaneKey)
  if (!targetKeys) {
    targetKeys = new Set()
    pendingKeysByPane.set(toPaneKey, targetKeys)
  }
  for (const { callId, entry } of moved) {
    const nextKey = pendingToolInputKey(toPaneKey, callId)
    const nextBytes = Math.max(
      0,
      entry.bytes -
        Buffer.byteLength(pendingToolInputKey(fromPaneKey, callId)) +
        Buffer.byteLength(nextKey)
    )
    const existing = pendingToolInputs.get(nextKey)
    if (existing) {
      pendingToolInputBytes = Math.max(0, pendingToolInputBytes - existing.bytes)
      pendingToolInputs.delete(nextKey)
      const keys = pendingKeysByPane.get(toPaneKey)
      if (keys) {
        keys.delete(nextKey)
        if (keys.size === 0) {
          pendingKeysByPane.delete(toPaneKey)
        }
      }
    }
    pendingToolInputs.set(nextKey, {
      ...entry,
      paneKey: toPaneKey,
      bytes: nextBytes,
      recordedAt: now
    })
    pendingToolInputBytes += nextBytes
    targetKeys.add(nextKey)
  }
  pendingKeysByPane.set(toPaneKey, targetKeys)
}
