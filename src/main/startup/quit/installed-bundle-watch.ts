import { watch, type FSWatcher } from 'node:fs'
import { basename, dirname } from 'node:path'

export type InstalledBundleWatchTarget = {
  directory: string
  bundleName: string
}

export function resolveInstalledBundleWatchTarget(
  appPath: string,
  platform: NodeJS.Platform = process.platform
): InstalledBundleWatchTarget | null {
  if (platform !== 'darwin') {
    return null
  }
  let current = appPath
  while (true) {
    const parent = dirname(current)
    if (parent === current) {
      return null
    }
    const name = basename(current)
    if (name.endsWith('.app')) {
      return { directory: parent, bundleName: name }
    }
    current = parent
  }
}

export function watchInstalledBundleDirectory(
  appPath: string,
  onChange: () => void,
  { debounceMs = 100 }: { debounceMs?: number } = {}
): () => void {
  const target = resolveInstalledBundleWatchTarget(appPath)
  if (!target) {
    return () => undefined
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  let watcher: FSWatcher
  try {
    watcher = watch(target.directory, (_event, filename) => {
      if (filename && String(filename) !== target.bundleName) {
        return
      }
      if (timer !== undefined) {
        clearTimeout(timer)
      }
      timer = setTimeout(() => {
        timer = undefined
        onChange()
      }, debounceMs)
    })
    watcher.on('error', () => watcher.close())
  } catch {
    return () => undefined
  }
  return () => {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
    watcher.close()
  }
}
