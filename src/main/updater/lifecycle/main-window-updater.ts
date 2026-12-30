import type { BrowserWindow } from 'electron'
import type { NativeSettingsProjection } from '../../core-desktop/native-settings-projection'
import type { OrcaRuntimeService } from '../../runtime/orca-runtime'
import type { PreQuitCleanupFailureMode, UpdateInstallMode } from './updater-state'
import { markUpdaterSetupRegistered } from './updater-setup-registration'

type UpdaterSetupHooks = {
  onBeforeUpdateQuit?: () => void | Promise<void>
  onBeforeUpdateQuitFailure?: PreQuitCleanupFailureMode
  updateInstallMode?: UpdateInstallMode
  isServeMode?: boolean
  hasWorkingAgents?: () => boolean
}

// A local build has no publisher. Resolve startup waiters without timers or network access.
export function ensureAutoUpdaterConfigured(): Promise<void> {
  return Promise.reject(new Error('HACL local builds do not have an update channel.'))
}

export function setupHeadlessServeAutoUpdater(
  _nativeSettings: NativeSettingsProjection,
  _runtime: Pick<OrcaRuntimeService, 'getAgentStatusSnapshotFn'>,
  _options: UpdaterSetupHooks
): void {
  markUpdaterSetupRegistered()
}

export function scheduleMainWindowAutoUpdaterSetup(
  _mainWindow: BrowserWindow,
  _nativeSettings: NativeSettingsProjection,
  _options?: UpdaterSetupHooks
): void {
  markUpdaterSetupRegistered()
}
