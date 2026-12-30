import { keybindingMatchesInput } from '../../../../shared/keybindings/matching'
import { getEffectiveKeybindingsForAction } from '../../../../shared/keybindings/effective'
import { parseKeybinding } from '../../../../shared/keybindings/parser'
import type { KeybindingActionId, KeybindingOverrides } from '../../../../shared/keybindings/types'
import type { ShortcutDispatchInput } from '@/lib/app-commands/app-command-input'

export const DEFERRED_APP_ACTIONS: readonly KeybindingActionId[] = [
  'sidebar.childWorkspaces.toggle'
]

const GLOBAL_DISPATCH_ACTION_IDS: readonly KeybindingActionId[] = [
  ...new Set<KeybindingActionId>([
    'sidebar.search.toggle',
    'tab.close',
    'floatingWorkspace.maximize',
    ...DEFERRED_APP_ACTIONS,
    'sourceControl.sendReviewNotes'
  ])
]

function isBareOrShiftOnlyBinding(binding: string): boolean {
  const parsed = parseKeybinding(binding)
  return (
    parsed !== null &&
    !parsed.mod &&
    !parsed.meta &&
    !parsed.control &&
    !parsed.alt &&
    !parsed.doubleTapModifier
  )
}

function collectBareOrShiftOnlyBindings(
  platform: NodeJS.Platform,
  actionIds: readonly KeybindingActionId[],
  overrides: KeybindingOverrides | undefined
): string[] {
  const result: string[] = []
  for (const actionId of actionIds) {
    for (const binding of getEffectiveKeybindingsForAction(actionId, platform, overrides)) {
      if (isBareOrShiftOnlyBinding(binding)) {
        result.push(binding)
      }
    }
  }
  return result
}

export function createBareOrShiftOnlyKeybindingMatcher(
  platform: NodeJS.Platform,
  actionIds: readonly KeybindingActionId[] = GLOBAL_DISPATCH_ACTION_IDS
) {
  let cachedOverrides: KeybindingOverrides | undefined
  let cachedBindings: string[] = []

  return function canSkipPlainKeystroke(
    input: ShortcutDispatchInput,
    overrides: KeybindingOverrides | undefined
  ): boolean {
    if (
      input.doubleTapModifier ||
      input.metaKey ||
      input.ctrlKey ||
      input.altKey ||
      input.altGraph
    ) {
      return false
    }
    if (cachedOverrides !== overrides) {
      cachedOverrides = overrides
      cachedBindings = collectBareOrShiftOnlyBindings(platform, actionIds, overrides)
    }
    if (cachedBindings.length === 0) {
      return true
    }
    return !cachedBindings.some((binding) => keybindingMatchesInput(binding, input, platform))
  }
}

export function dispatchLazyAppActions<TActionId extends string>(
  actionIds: readonly TActionId[],
  matchAction: (actionId: TActionId) => boolean,
  buildHandlers: () => ReadonlyMap<TActionId, () => boolean>
): boolean {
  let handlers: ReadonlyMap<TActionId, () => boolean> | null = null
  for (const actionId of actionIds) {
    if (!matchAction(actionId)) {
      continue
    }
    if (handlers === null) {
      handlers = buildHandlers()
    }
    if (handlers.get(actionId)?.() === true) {
      return true
    }
  }
  return false
}
