import type { BrowserWindow } from 'electron'
import { registerHostFrameNavigationGuard } from './host-frame-navigation-guard'
import { installPrivilegedWindowNavigationPolicy } from './privileged-window-navigation'
import { installNativeChatVisualGuestTheme } from '../../host/native-chat-visual-guest-theme'
import { whenBrowserHubLoaded } from '../../browser/hub/browser-hub-loader'
import type { BrowserWebviewHostPolicy } from './browser-webview-host-policy'

export function installMainWindowWebviewSecurity(mainWindow: BrowserWindow): void {
  const host = mainWindow.webContents
  installNativeChatVisualGuestTheme(mainWindow)
  installPrivilegedWindowNavigationPolicy(host)
  host.setWebRTCIPHandlingPolicy('disable_non_proxied_udp')
  // Install containment before any chat srcdoc frame is created.
  registerHostFrameNavigationGuard(host)

  let browserPolicy: BrowserWebviewHostPolicy | null = null
  const stopWaiting = whenBrowserHubLoaded((hub) => {
    if (!host.isDestroyed()) {
      browserPolicy = hub.installBrowserWebviewHostPolicy(mainWindow)
    }
  })
  host.once('destroyed', stopWaiting)

  host.on('will-attach-webview', (event, webPreferences, params) => {
    // Browser, document and extension guests attach only after the IPC that minted them loaded the hub.
    if (!browserPolicy) {
      event.preventDefault()
      return
    }
    browserPolicy.willAttach(event, webPreferences, params)
  })

  host.on('did-attach-webview', (_event, guest) => {
    browserPolicy?.didAttach(guest)
  })
}
