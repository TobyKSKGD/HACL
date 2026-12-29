import { app, BrowserWindow, nativeImage } from 'electron'
import haclIcon from '../../../../resources/icon.png?asset'
import { CUSTOM_APP_ICON_ID, normalizeAppIconId } from '#shared/app-lifecycle/identity/app-icon'
import { getCustomAppIconPath, getCustomAppIconRevision, hasCustomAppIcon } from './custom-app-icon'
import { fitAppIconToPlatformShape } from './platform-app-icon-shape'

export function getAppIconPath(value: unknown): string {
  return normalizeAppIconId(value) === CUSTOM_APP_ICON_ID && hasCustomAppIcon()
    ? getCustomAppIconPath()
    : haclIcon
}

let customAppIconImageCache: { revision: number; image: Electron.NativeImage } | null = null

export function createAppIconImage(value: unknown): Electron.NativeImage {
  const iconPath = getAppIconPath(value)
  // Built-in assets already follow each platform's icon shape; only imported art needs fitting.
  if (iconPath !== getCustomAppIconPath()) {
    return nativeImage.createFromPath(iconPath)
  }
  const revision = getCustomAppIconRevision()
  if (customAppIconImageCache?.revision !== revision) {
    // Shaping is a full-size pixel pass, so run it once per imported file.
    const image = fitAppIconToPlatformShape(nativeImage.createFromPath(iconPath))
    customAppIconImageCache = { revision, image }
  }
  return customAppIconImageCache.image
}

export function applyAppIcon(value: unknown): void {
  const image = createAppIconImage(value)
  if (image.isEmpty()) {
    return
  }
  if (process.platform === 'darwin') {
    const useBundle = app.isPackaged && normalizeAppIconId(value) !== CUSTOM_APP_ICON_ID
    app.dock?.setIcon(useBundle ? nativeImage.createEmpty() : image)
  }
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.setIcon(image)
    }
  }
}
