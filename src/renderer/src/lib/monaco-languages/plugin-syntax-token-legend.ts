// Why these names: Monaco themes style Monaco's own token names (`type`, `number`, `keyword.flow`,
// …) rather than TextMate scopes, so plugin grammars are mapped onto them. Names the built-in
// themes leave plain (`function`, `identifier`, `operator`) or style by parent (`keyword.heading`)
// only take a color from a plugin theme's `tokenColors`.
export const PLUGIN_SYNTAX_TOKEN_TYPES = [
  'comment',
  'string',
  'regexp',
  'number',
  'constant',
  'keyword',
  'keyword.flow',
  'type',
  'variable.parameter',
  'variable.predefined',
  'tag',
  'attribute.name',
  'attribute.value',
  'delimiter',
  'annotation',
  'invalid',
  'emphasis',
  'strong',
  'function',
  'identifier',
  'operator',
  'keyword.heading',
  'string.link',
  'string.raw'
] as const

/** Monaco's semantic token encoding (delta line, delta start, length, type, modifiers) from the
 *  worker's absolute (line, start, length, legend index) quads. */
export function encodePluginSyntaxTokens(data: Uint32Array): Uint32Array {
  const encoded = new Uint32Array((data.length / 4) * 5)
  let previousLine = 0
  let previousStart = 0
  let out = 0
  for (let offset = 0; offset < data.length; offset += 4) {
    const line = data[offset] ?? 0
    const start = data[offset + 1] ?? 0
    encoded[out] = line - previousLine
    encoded[out + 1] = line === previousLine ? start - previousStart : start
    encoded[out + 2] = data[offset + 2] ?? 0
    encoded[out + 3] = data[offset + 3] ?? 0
    out += 5
    previousLine = line
    previousStart = start
  }
  return encoded
}
