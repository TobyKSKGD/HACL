import type { App } from 'electron'

// HACL has no registered deep-link scheme. Leave the user's Orca handler alone.
export function registerOrcaProtocolClient(
  _app: Pick<App, 'isPackaged' | 'isDefaultProtocolClient' | 'setAsDefaultProtocolClient'>,
  _options: { platform: NodeJS.Platform; desktopLaunch: boolean }
): boolean {
  return false
}
