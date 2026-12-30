// The owner's and a teammate's terminals in a shared agent's Home, and the hook rows their agents
// report, for the teammate-terminal tests.
import { chatTabCommandsSettled } from '../../runtime/terminal/layout/session-layout-apply.test-fixture'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { committingSpawn } from '../../runtime/terminal/layout/bind-first-pane.test-fixture'
import type { rig } from './teammate-tabs.test-support'

export type Rig = Awaited<ReturnType<typeof rig>>

/** The host's terminals start as the desktop's do: each spawn a live process under the id it was
 *  asked for, else one the daemon names in the workspace, recorded as it starts (before it
 *  registers); a kill its exit. */
export function startTerminalsOnTheHost(r: Rig, onSpawn?: (shellOverride?: string) => void) {
  r.runtime.graphAuthority.status = 'ready'
  r.runtime.parts.ptyHost.setPtyController({
    spawn: committingSpawn(r.runtime, async ({ sessionId, worktreeId, shellOverride }) => {
      onSpawn?.(shellOverride)
      const id = sessionId ?? `${worktreeId}@@${randomUUID()}`
      r.runtime.vouchSpawnedTerminal(id)
      return { id }
    }),
    write: () => true,
    kill: (ptyId) => {
      void r.runtime.parts.exits.onPtyExit(ptyId, 0)
      return true
    },
    getForegroundProcess: async () => null
  })
}

const Terminal = z.object({
  // Ready to attach: the client streams it by this handle.
  tab: z.looseObject({ id: z.string(), ptyId: z.string(), terminal: z.string() })
})
export const openTerminal = async (r: Rig, deviceId: string, worktreeId = r.workspace) =>
  Terminal.parse(
    await r.call(deviceId, 'session.tabs.createTerminal', { worktree: `id:${worktreeId}` })
  ).tab

export /** The owner's and Mate's terminals in the Home, opened before the owner's window is watched. */
async function bothTerminals(r: Rig) {
  startTerminalsOnTheHost(r)
  const owners = await openTerminal(r, 'owner-desk')
  const mates = await openTerminal(r, 'mate-desk')
  await chatTabCommandsSettled()
  return { owners, mates }
}
