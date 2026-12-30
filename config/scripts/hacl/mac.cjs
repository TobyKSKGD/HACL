// Local, single-architecture desktop. No release tooling, upload or global CLI installation.
const { join, resolve } = require('node:path')
const {
  createPackagedRuntimeNodeModuleResources,
  prunePackagedRuntimeNodeModules
} = require('../../packaged-runtime-node-modules.cjs')

const target = `darwin-${process.arch}`
const localBuildVersion = process.env.ORCA_LOCAL_BUILD_VERSION?.trim()
const helpers = ['keyboard-layout', 'notification-status', 'process-footprint', 'socket-owner'].map(
  (name) => ({
    from: `native/${name}-macos/.build/release/orca-${name}`,
    to: `MacOS/orca-${name}`
  })
)
for (const name of ['provider-exec', 'process-query']) {
  const dir = name === 'process-query' ? 'process-query-macos' : name
  helpers.push({
    from: `native/${dir}/.build/${target}/orca-${name}`,
    to: `MacOS/orca-${name}`
  })
}

module.exports = {
  appId: 'io.github.tobykskgd.hacl',
  productName: 'HACL',
  ...(localBuildVersion ? { extraMetadata: { version: localBuildVersion } } : {}),
  electronDist: resolve('node_modules/electron/dist'),
  npmRebuild: false,
  publish: null,
  directories: { buildResources: 'resources/build' },
  files: [
    'out/{main,cli,preload,renderer,shared}/**/*',
    'out/package.json',
    '!out/**/*.map',
    '!out/renderer/.vite/**',
    'resources/{icon.png,logo.svg,tray/**,notification-sounds/**,notebook/**,licenses/**}',
    '!node_modules{,/**/*}'
  ],
  asarUnpack: ['out/**', 'resources/**'],
  mac: {
    icon: 'resources/build/icon.icns',
    identity: null,
    hardenedRuntime: false,
    target: 'dir',
    extraFiles: helpers,
    extraResources: [
      ...createPackagedRuntimeNodeModuleResources('darwin'),
      ...['onboarding/feature-wall', 'native-chat-visuals', 'plugins/launch'].map((to) => ({
        from: `resources/${to}`,
        to
      })),
      {
        from: 'native/worktree-cow-clone/.build/orca-worktree-cow-clone',
        to: 'bin/orca-worktree-cow-clone'
      },
      { from: 'resources/hacl/bin/orca', to: 'bin/orca' },
      { from: 'native/menu-bar-macos/.build/release/Orca Menu Bar.app', to: 'Orca Menu Bar.app' },
      { from: 'out/native', to: '.', filter: ['*.node'] }
    ]
  },
  afterPack({ appOutDir, arch }) {
    const resources = join(appOutDir, 'HACL.app', 'Contents', 'Resources')
    prunePackagedRuntimeNodeModules(resources, 'darwin', arch)
  }
}
