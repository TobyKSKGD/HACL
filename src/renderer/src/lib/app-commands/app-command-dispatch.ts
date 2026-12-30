import type { KeybindingActionId } from '../../../../shared/keybindings/types'

export type AppCommandSource =
  | 'plugin-keybinding'
  | 'plugin-palette'
  | 'plugin-host'
  | 'plugin-replacement'
export type AppCommandDispatcher = (
  actionId: KeybindingActionId,
  source: AppCommandSource
) => boolean

let currentDispatcher: AppCommandDispatcher | null = null

export function registerAppCommandDispatcher(dispatcher: AppCommandDispatcher): () => void {
  currentDispatcher = dispatcher
  return () => {
    if (currentDispatcher === dispatcher) {
      currentDispatcher = null
    }
  }
}
