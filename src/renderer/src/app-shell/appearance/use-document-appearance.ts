import { useEffect } from 'react'
import { buildAppFontFamily } from '@/app-shell/appearance/app-font-family'
import { applyCodeFontSmoothing } from '@/lib/editor/appearance/code-font-smoothing'
import { applyMarkdownCodeFontFamily } from '@/lib/editor/appearance/markdown-code-font'
import { useSplitDividerSetting } from '@/hooks/theme/use-split-divider-setting'
import { rebuildAllTerminalWebglRenderers } from '@/lib/pane-manager/pane-manager-registry'
import { syncRootCssNumber } from './root-css-number'
import {
  findCodeEditorTheme,
  paintCodeEditorColors,
  resolveCodeEditorTheme
} from '../../lib/editor/appearance/code-editor-theme'
import { useCodeEditorThemeStore } from '../../store/appearance/code-editor-theme'
import { useAppThemePaint } from './use-app-theme-paint'
import { scheduleRuntimeGraphSync } from '../../runtime/sync-runtime-graph/graph-sync-scheduler'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useReduceVisualEffects } from '@/hooks/theme/use-reduce-visual-effects'

export function useDocumentAppearance(): void {
  const { theme, dark, requestedDark } = useAppThemePaint()
  const editorTheme = findCodeEditorTheme(
    useAppStoreKey('settings', (settings) =>
      dark ? settings?.editorThemeDark : settings?.editorThemeLight
    )
  )
  useSplitDividerSetting()
  const appFontFamily = useAppStoreKey('settings', (settings) => settings?.appFontFamily)
  const codeFontSmoothing = useAppStoreKey('settings', (settings) => settings?.codeFontSmoothing)
  const editorFontFamily = useAppStoreKey('settings', (settings) => settings?.editorFontFamily)
  const reduceEffects = useReduceVisualEffects(
    useAppStoreKey('settings', (settings) => settings?.reduceVisualEffects)
  )
  const surfaceOpacity = useAppStoreKey(
    'settings',
    (settings) => settings?.terminalBackgroundOpacity ?? 1
  )
  useEffect(() => {
    syncRootCssNumber('--orca-window-surface-opacity', surfaceOpacity, 1)
  }, [surfaceOpacity])
  void reduceEffects

  useEffect(() => {
    if (theme === 'system') {
      // System theme changes don't mutate the store, so mobile terminal colors need an explicit graph republish.
      scheduleRuntimeGraphSync()
    }
  }, [theme, dark, requestedDark])

  useEffect(() => {
    if (!theme) {
      return
    }
    const codeEditorTheme = resolveCodeEditorTheme({ dark, selected: editorTheme })
    paintCodeEditorColors(codeEditorTheme.override)
    useCodeEditorThemeStore.setState(codeEditorTheme)
  }, [editorTheme, theme, dark])

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--app-font-family',
      buildAppFontFamily(appFontFamily)
    )
  }, [appFontFamily])

  useEffect(() => {
    applyMarkdownCodeFontFamily(editorFontFamily)
  }, [editorFontFamily])

  useEffect(() => {
    // WebGL glyph atlases keep the smoothing they were created with; rebuild only on a real change.
    if (applyCodeFontSmoothing(codeFontSmoothing)) {
      rebuildAllTerminalWebglRenderers('code-font-smoothing')
    }
  }, [codeFontSmoothing])
}
