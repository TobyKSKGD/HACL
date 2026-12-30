import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'

// Diff URIs can be opaque, and JSX shares its Monaco language id with JavaScript.
const filePaths = new WeakMap<monaco.editor.ITextModel, string>()

export function syntaxFilePath(model: monaco.editor.ITextModel): string {
  return filePaths.get(model) ?? model.uri.path
}

/**
 * Puts kept models on the editor's language. @monaco-editor/react reuses a kept model without
 * resetting its language and drops a language change that arrives before the editor is ready.
 */
export function applyModelLanguage(
  models: readonly (monaco.editor.ITextModel | null | undefined)[],
  language: string,
  filePath: string
): void {
  for (const model of models) {
    if (!model || model.isDisposed()) {
      continue
    }
    filePaths.set(model, filePath)
    if (model.getLanguageId() !== language) {
      monaco.editor.setModelLanguage(model, language)
    }
  }
}
