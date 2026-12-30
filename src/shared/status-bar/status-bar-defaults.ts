import type { PersistedUIState } from '../orca-profiles/persisted-ui-state-types'
import type { StatusBarItem } from '../ui-chrome/ui-chrome-types'

export const DEFAULT_STATUS_BAR_ITEMS: StatusBarItem[] = [
  'claude',
  'codex',
  'gemini',
  'antigravity',
  'opencode-go',
  'kimi',
  'minimax',
  'grok',
  'cursor',
  'zcode',
  'muse',
  'deepseek',
  'mistral-vibe',
  'ssh',
  'resource-usage',
  'ports',
  'git-blame'
]

/** One-time additions for profiles saved before the item joined the default list. */
const DEFAULT_ON_STATUS_BAR_ITEMS = [
  ['_portsStatusBarDefaultAdded', 'ports'],
  ['_kimiStatusBarDefaultAdded', 'kimi'],
  ['_minimaxStatusBarDefaultAdded', 'minimax'],
  ['_antigravityStatusBarDefaultRestored', 'antigravity'],
  ['_grokStatusBarDefaultAdded', 'grok'],
  ['_cursorStatusBarDefaultAdded', 'cursor'],
  ['_zcodeStatusBarDefaultAdded', 'zcode'],
  ['_museStatusBarDefaultAdded', 'muse'],
  ['_deepseekStatusBarDefaultAdded', 'deepseek'],
  ['_mistralVibeStatusBarDefaultAdded', 'mistral-vibe'],
  ['_gitBlameStatusBarDefaultAdded', 'git-blame']
] as const satisfies readonly (readonly [keyof PersistedUIState, StatusBarItem])[]

/** Items default-on in upstream Orca that HACL turns off; stripped once so a later manual add sticks. */
const DEFAULT_OFF_STATUS_BAR_ITEMS = [
  ['_copilotStatusBarDefaultRemoved', 'copilot']
] as const satisfies readonly (readonly [keyof PersistedUIState, StatusBarItem])[]

type DefaultOnStatusBarFlag = (typeof DEFAULT_ON_STATUS_BAR_ITEMS)[number][0]
type StatusBarDefaultFlag =
  | DefaultOnStatusBarFlag
  | (typeof DEFAULT_OFF_STATUS_BAR_ITEMS)[number][0]

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: one entry per flag.
export const DEFAULT_ON_STATUS_BAR_FLAGS = Object.fromEntries(
  [...DEFAULT_ON_STATUS_BAR_ITEMS, ...DEFAULT_OFF_STATUS_BAR_ITEMS].map(([flag]) => [flag, true])
) as Readonly<Record<StatusBarDefaultFlag, true>>

export function migrateStatusBarItems(items: readonly string[] | undefined): StatusBarItem[] {
  const source = Array.isArray(items) ? items : DEFAULT_STATUS_BAR_ITEMS
  const out: string[] = []
  for (const id of source) {
    const mapped = id === 'memory' || id === 'sessions' ? 'resource-usage' : id
    if (!out.includes(mapped)) {
      out.push(mapped)
    }
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: saved ids, with retired ones renamed.
  return out as StatusBarItem[]
}

/** Adds each default-on item once and strips each default-off item once; a recorded flag keeps a later user change. */
export function applyDefaultOnStatusBarItems(
  ui: Partial<Pick<PersistedUIState, 'statusBarItems' | StatusBarDefaultFlag>> | undefined
): {
  items: StatusBarItem[]
  flags: Readonly<Record<StatusBarDefaultFlag, true>>
  needsSave: boolean
} {
  let items = migrateStatusBarItems(ui?.statusBarItems)
  let needsSave = false
  for (const [flag, item] of DEFAULT_ON_STATUS_BAR_ITEMS) {
    if (ui?.[flag] === true) {
      continue
    }
    needsSave = true
    if (!items.includes(item)) {
      items = [...items, item]
    }
  }
  for (const [flag, item] of DEFAULT_OFF_STATUS_BAR_ITEMS) {
    if (ui?.[flag] === true) {
      continue
    }
    needsSave = true
    if (items.includes(item)) {
      items = items.filter((existing) => existing !== item)
    }
  }
  return { items, flags: DEFAULT_ON_STATUS_BAR_FLAGS, needsSave }
}
