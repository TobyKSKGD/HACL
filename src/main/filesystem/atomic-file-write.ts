import { randomUUID } from 'node:crypto'
import { rm, writeFile } from 'node:fs/promises'
import { renameFileWithWindowsRetryAsync } from '#shared/file-write/windows-retry-file-operations'

export type AtomicWriteOptions = { mode?: number; isCurrent?: () => Promise<boolean> }

export async function writeFileAtomically(
  target: string,
  contents: string | Uint8Array,
  options?: AtomicWriteOptions
): Promise<void> {
  const temporary = `${target}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, contents, { encoding: 'utf8', mode: options?.mode })
    await renameFileWithWindowsRetryAsync(temporary, target, options?.isCurrent)
  } finally {
    await rm(temporary, { force: true }).catch(() => undefined)
  }
}
