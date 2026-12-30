import type {
  KeybindingActionId,
  KeybindingInput,
  KeybindingMatchOptions,
  KeybindingOverrides
} from '../../../../shared/keybindings/types'
import {
  type fileSearchClaimsTextKey,
  textFieldClaimsActionKey
} from '../keyboard/text-field-shortcut-policy'
import {
  isFloatingWorkspacePanelFocused,
  isFloatingWorkspaceTerminalInputTarget
} from '@/store/workspaces/floating/floating-workspace-terminal-actions'
import { matchFloatingWorkspacePanelChord } from '@/lib/keyboard/floating-workspace-shortcut-policy'
import { digitFromInput } from '../../../../shared/keybindings/matching'

export function globalShortcutTargetYields(
  input: KeybindingInput & Parameters<typeof fileSearchClaimsTextKey>[0],
  platform: NodeJS.Platform,
  overrides: KeybindingOverrides | undefined,
  options: KeybindingMatchOptions,
  actionId?: KeybindingActionId,
  floatingWorkspaceShortcutsActive = false
): boolean {
  if (
    textFieldClaimsActionKey(input, actionId) ||
    isFloatingWorkspaceTerminalInputTarget(input.target)
  ) {
    return true
  }
  if (!isFloatingWorkspacePanelFocused()) {
    return false
  }
  const panelChord = matchFloatingWorkspacePanelChord(
    input,
    platform,
    null,
    overrides,
    options,
    options,
    { floatingWorkspaceShortcutsActive }
  )
  return (
    panelChord !== null && (panelChord.kind !== 'index' || digitFromInput(input, platform) !== null)
  )
}
