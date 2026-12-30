import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildHaclApp, haclAppBundlePath } from './build-mac.mjs'
import { installHaclApp } from './install-mac.mjs'

const ROOT = resolve(import.meta.dirname, '../../..')

function parseArgs(argv) {
  const options = {
    skipBuild: false,
    target: join(homedir(), 'Applications', 'HACL.app')
  }
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index]
    if (argument === '--skip-build') {
      options.skipBuild = true
    } else if (argument.startsWith('--target=')) {
      options.target = resolve(argument.slice('--target='.length))
    } else if (argument === '--target') {
      const value = argv[++index]
      if (!value) {
        throw new Error('--target requires a path')
      }
      options.target = resolve(value)
    } else if (argument === '--') {
      continue
    } else {
      throw new Error(`Unknown option: ${argument}`)
    }
  }
  return options
}

export function updateMacApp(options = {}) {
  const root = options.root ?? ROOT
  const target = options.target ?? join(homedir(), 'Applications', 'HACL.app')
  const source = options.source ?? haclAppBundlePath(root)
  if (!options.skipBuild) {
    buildHaclApp({ root })
  } else if (!existsSync(source)) {
    throw new Error(`Built HACL.app not found at ${source}. Run without --skip-build first.`)
  }
  return installHaclApp({ source, target })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = parseArgs(process.argv.slice(2))
  const result = updateMacApp(options)
  console.log(`[hacl] Updated ${result.target}${result.version ? ` (${result.version})` : ''}`)
  if (result.backup) {
    console.log(`[hacl] Previous build kept at ${result.backup}`)
  }
  console.log(
    '[hacl] A running HACL window will detect the replaced bundle and offer Restart; otherwise open the app normally.'
  )
}
