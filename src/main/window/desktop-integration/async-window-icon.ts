import { access } from 'node:fs/promises'
import type { BrowserWindow } from 'electron'
import haclIcon from '../../../../resources/icon.png?asset'
import { CUSTOM_APP_ICON_ID, normalizeAppIconId } from '#shared/app-lifecycle/identity/app-icon'
import { getCustomAppIconPath } from './custom-app-icon'

/** Resolve the window icon path without synchronous fs calls. */
export async function resolveAsyncWindowIconPath(value: unknown): Promise<string> {
  const iconId = normalizeAppIconId(value)
  if (iconId !== CUSTOM_APP_ICON_ID) {
    return haclIcon
  }
  const customPath = getCustomAppIconPath()
  try {
    await access(customPath)
    return customPath
  } catch {
    return haclIcon
  }
}

/** Apply the configured app icon to a newly created non-macOS window asynchronously. */
export function applyAsyncWindowIcon(window: BrowserWindow, value: unknown): void {
  if (process.platform === 'darwin') {
    return
  }
  void resolveAsyncWindowIconPath(value)
    .then((iconPath) => {
      if (!window.isDestroyed()) {
        window.setIcon(iconPath)
      }
    })
    .catch(() => {})
}
