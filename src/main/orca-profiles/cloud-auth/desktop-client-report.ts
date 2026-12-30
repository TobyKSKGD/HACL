import { hostname } from 'node:os'
import { getAppEnvironment, hasAppEnvironment } from '#shared/app-lifecycle/app-environment'
import { getVersionChannel } from '#shared/updater/release-channel'
import type { OrcaCloudCapabilities } from '#shared/orca-profiles/orca-cloud-capabilities'
import { getDesktopReportingOrgIds } from '#shared/orca-profiles/orca-cloud-team-policy'
import type { OrcaCloudSessionIdentity } from '../cloud-session/profile-cloud-session-store'
import { getRequiredPluginFailureHeader } from '../../plugins/catalog/required-plugin-failures'
import { isDeviceManaged } from '../managed-policy/managed-policy-state'

export function collectAuthorizedDesktopReport(
  capabilities: OrcaCloudCapabilities,
  identity: OrcaCloudSessionIdentity | undefined
): Record<string, string> | undefined {
  if (!getDesktopReportingOrgIds(capabilities).length || !hasAppEnvironment()) {
    return undefined
  }
  const version = getAppEnvironment().getVersion()
  const channel = getVersionChannel(version)
  const fields = [`v=${version}`, `os=${process.platform}-${process.arch}`]
  if (channel) {
    fields.push(`ch=${channel}`)
  }
  fields.push('upd=idle')
  const label = hostname().slice(0, 256).toWellFormed()
  if (label) {
    fields.push(`label=${encodeURIComponent(label)}`)
  }
  if (isDeviceManaged()) {
    fields.push('mdm=1')
  }
  const failures = getRequiredPluginFailureHeader(identity)
  return {
    'x-orca-client': fields.join('; '),
    'x-orca-app-version': version,
    ...(failures !== undefined ? { 'x-orca-required-plugin-failures': failures } : {})
  }
}
