import { useDocumentDarkTheme } from '@/hooks/theme/use-document-dark-theme'
import { useForcedColorsPalette } from '@/hooks/theme/use-forced-colors-palette'
import { useCodeEditorThemeStore } from '@/store/appearance/code-editor-theme'

/** The Monaco theme every editor surface uses: the built-in vs / vs-dark. */
export function useMonacoTheme(isDarkOverride?: boolean): string {
  const documentDark = useDocumentDarkTheme()
  const editorBase = useCodeEditorThemeStore((state) => state.override?.base)
  const isDark = editorBase ? editorBase === 'dark' : (isDarkOverride ?? documentDark)
  const forcedColors = useForcedColorsPalette()
  if (forcedColors) {
    return forcedColors.dark ? 'hc-black' : 'hc-light'
  }
  return isDark ? 'vs-dark' : 'vs'
}
