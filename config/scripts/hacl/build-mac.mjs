import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { getLocalBuildIdentity } from '../desktop-distribution/macos/build-mac-local.mjs'
import { buildMenuBarApp } from '../native-build/macos/build-menu-bar-macos.mjs'

const ROOT = resolve(import.meta.dirname, '../../..')

export function haclAppBundlePath(root = process.cwd()) {
  return join(root, 'dist', process.arch === 'arm64' ? 'mac-arm64' : 'mac', 'HACL.app')
}

export function buildHaclApp({ root = ROOT } = {}) {
  if (process.platform !== 'darwin') {
    throw new Error('Use macOS to build HACL.app.')
  }
  const previousCwd = process.cwd()
  process.chdir(root)
  try {
    const identity = getLocalBuildIdentity()
    const version = process.env.ORCA_LOCAL_BUILD_VERSION?.trim() || identity.version
    const commit = process.env.ORCA_BUILD_COMMIT?.trim() || identity.commit
    const env = {
      ...process.env,
      ELECTRON_EXEC_PATH: resolve(
        'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'
      ),
      ORCA_BUILD_COMMIT: commit,
      ORCA_BUILD_OUTPUT_CACHE: '0',
      ORCA_LOCAL_BUILD_VERSION: version
    }
    const run = (program, ...args) =>
      execFileSync(program, args, { cwd: root, env, stdio: 'inherit' })
    const script = (name, ...args) =>
      run(process.execPath, resolve('config/scripts', `${name}.mjs`), ...args)

    script('workspace-package-build/build-workspace-packages')
    script('native-build/node-addons/ensure-native-runtime', '--runtime=electron')
    for (const helper of [
      'keyboard-layout',
      'notification-status',
      'process-footprint',
      'socket-owner'
    ]) {
      script(`native-build/macos/build-${helper}-macos`, '--single-arch')
    }
    buildMenuBarApp({ singleArch: true })
    script('native-build/build-worktree-cow-clone')
    script('cli-build/build-cli')
    script('cli-build/verify-cli-bin', '--fix-executable', '--fix-package-json', '--run-help')
    script('desktop-build/execution/run-electron-vite-build')
    run(
      resolve('node_modules/.bin/electron-builder'),
      '--config',
      'config/scripts/hacl/mac.cjs',
      '--mac',
      '--dir',
      '--publish',
      'never'
    )
    const bundle = haclAppBundlePath(root)
    run('codesign', '--force', '--deep', '--sign', '-', bundle)
    run('codesign', '--verify', '--deep', '--strict', bundle)
    console.log(`HACL app built at ${bundle} (${version}, ${commit})`)
    return { bundle, version, commit }
  } finally {
    process.chdir(previousCwd)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildHaclApp()
}
