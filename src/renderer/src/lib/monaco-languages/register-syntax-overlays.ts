import type * as Monaco from 'monaco-editor'
import { syntaxFilePath } from './plugin-syntax-editor-options'
import { encodePluginSyntaxTokens } from './plugin-syntax-token-legend'
import { SYNTAX_OVERLAY_TOKEN_TYPES } from './pierre-range-legend'
import { pierreRangeTokens } from './pierre-range-tokens'

const OVERLAY_CORE_LANGUAGES = [
  'typescript',
  'javascript',
  'json',
  'css',
  'scss',
  'less',
  'html',
  'markdown'
] as const

/** Paint through Monaco's range API while retaining the core language's editing services. */
export function registerSyntaxOverlays(monaco: Pick<typeof Monaco, 'languages' | 'editor'>): void {
  monaco.languages.registerDocumentRangeSemanticTokensProvider([...OVERLAY_CORE_LANGUAGES], {
    getLegend: () => ({ tokenTypes: SYNTAX_OVERLAY_TOKEN_TYPES, tokenModifiers: [] }),
    onDidChange: () => ({ dispose() {} }),
    async provideDocumentRangeSemanticTokens(model, range, token) {
      const version = model.getVersionId()
      const path = syntaxFilePath(model)
      const stale = (): boolean =>
        token.isCancellationRequested ||
        model.isDisposed() ||
        model.getVersionId() !== version ||
        syntaxFilePath(model) !== path
      const data = await pierreRangeTokens(monaco, model, path, range, token)
      if (stale()) {
        return null
      }
      return { data: data ? encodePluginSyntaxTokens(data) : new Uint32Array() }
    }
  })
}
