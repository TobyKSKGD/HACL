import type { BrowserWindow } from 'electron'
import type {
  InstallReadiness,
  LinuxPackageInstallInstructions,
  QuitAndInstallAdmission,
  UpdateCheckOptions,
  UpdateStatus
} from '../../shared/updater/update-status-types'
import type {
  RemoteServerUpdateInstallOptions,
  RemoteServerUpdateInstallResult,
  RemoteServerUpdaterSnapshot,
  RemoteServerUpdateSupport
} from '../../shared/remote-runtime/host-catalog/remote-server-update'
import type { ReleaseBuild, ReleaseChannel } from '../../shared/updater/release-channel'
import type { ReleaseBuildListOptions } from './releases/updater-release-build-cache'
import type { UpdaterSetupOptions } from './lifecycle/updater-setup'
import type { UpdateInstallMode } from './lifecycle/updater-state'
import { app } from 'electron'

// Do not load the upstream release client, even for manual or remote requests.
const unavailable = 'HACL local builds must be updated from the HACL repository.'

export function resolveUpdateInstallMode(isServeMode: boolean): UpdateInstallMode {
  return isServeMode ? 'unsupported-headless-serve' : 'interactive'
}

export function getUpdateStatus(): UpdateStatus {
  return { state: 'idle' }
}

export function getRemoteServerUpdateSupport(): RemoteServerUpdateSupport {
  return { automatic: false, installMode: 'interactive', reason: 'updater-unavailable' }
}

export function getRemoteServerUpdaterSnapshot(runtimeId: string): RemoteServerUpdaterSnapshot {
  return {
    runtimeId,
    appVersion: app.getVersion(),
    support: getRemoteServerUpdateSupport(),
    status: getUpdateStatus()
  }
}

export function checkForRemoteServerUpdate(
  runtimeId: string,
  _options?: UpdateCheckOptions
): RemoteServerUpdaterSnapshot {
  return getRemoteServerUpdaterSnapshot(runtimeId)
}

export const downloadRemoteServerUpdate = getRemoteServerUpdaterSnapshot

export function installRemoteServerUpdate(
  _runtimeId: string,
  _options?: RemoteServerUpdateInstallOptions
): RemoteServerUpdateInstallResult {
  throw new Error(unavailable)
}

export function checkForUpdatesFromMenu(_options?: UpdateCheckOptions): void {
  throw new Error(unavailable)
}

export function checkForUpdates(): void {
  throw new Error(unavailable)
}

export const downloadUpdate = checkForUpdates

export function quitAndInstall(): QuitAndInstallAdmission {
  return { accepted: false, reason: 'unsupported-install' }
}

export function getInstallReadiness(_expectedVersion?: string): InstallReadiness {
  return { ok: false, reason: 'unsupported-install' }
}

export function snoozeRequiredUpdate(): Promise<void> {
  return Promise.resolve()
}

export function isQuittingForUpdate(): boolean {
  return false
}

export const isNativeUpdateInstallUnderWay = isQuittingForUpdate

export async function getLinuxPackageInstallInstructions(): Promise<LinuxPackageInstallInstructions> {
  throw new Error(unavailable)
}

export async function showLinuxPackage(): Promise<void> {
  throw new Error(unavailable)
}

export async function listAvailableReleaseBuilds(
  _channel: ReleaseChannel,
  _options?: ReleaseBuildListOptions
): Promise<ReleaseBuild[]> {
  return []
}

export function setupAutoUpdater(
  _mainWindow: BrowserWindow | null,
  _opts?: UpdaterSetupOptions
): void {
  // Keep the IPC lifecycle contract without starting a release provider.
}

export const applyTeamPolicyBeforeQuit = () => undefined
export const applyAutomaticUpdatesSetting = applyTeamPolicyBeforeQuit
export const dismissNudge = applyTeamPolicyBeforeQuit
export const dismissAvailableUpdate = applyTeamPolicyBeforeQuit
