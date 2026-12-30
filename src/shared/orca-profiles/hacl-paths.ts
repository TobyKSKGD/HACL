// macOS can resolve ~/hacl to a ~/HACL checkout. Never populate a repository with private files.
export function haclHomeName(): string {
  return typeof process !== 'undefined' && process.env?.HACL_DEVELOPMENT === '1'
    ? 'hacl-dev'
    : 'hacl'
}
