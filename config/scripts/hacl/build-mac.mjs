import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { buildMenuBarApp } from '../native-build/macos/build-menu-bar-macos.mjs'

if (process.platform !== 'darwin') {
  throw new Error('Use macOS to build HACL.app.')
}
const executable = resolve('node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const env = { ...process.env, ELECTRON_EXEC_PATH: executable, ORCA_BUILD_OUTPUT_CACHE: '0' }
function run(program, ...args) {
  execFileSync(program, args, { env, stdio: 'inherit' })
}
function script(name, ...args) {
  run(process.execPath, resolve('config/scripts', `${name}.mjs`), ...args)
}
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
const bundle = join('dist', process.arch === 'arm64' ? 'mac-arm64' : 'mac', 'HACL.app')
run('codesign', '--force', '--deep', '--sign', '-', bundle)
run('codesign', '--verify', '--deep', '--strict', bundle)
console.log('HACL app built at', resolve(bundle))
