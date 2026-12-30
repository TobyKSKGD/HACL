import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

function verifyAppSignature(appPath) {
  execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'inherit' })
}

function readBundleVersion(appPath) {
  try {
    return execFileSync(
      '/usr/libexec/PlistBuddy',
      ['-c', 'Print :CFBundleShortVersionString', join(appPath, 'Contents', 'Info.plist')],
      { encoding: 'utf8' }
    ).trim()
  } catch {
    return null
  }
}

function copyAppBundle(source, destination) {
  rmSync(destination, { recursive: true, force: true })
  mkdirSync(dirname(destination), { recursive: true })
  execFileSync('ditto', [source, destination], { stdio: 'inherit' })
}

export function installHaclApp({ source, target }) {
  const sourcePath = resolve(source)
  const targetPath = resolve(target)
  if (!existsSync(join(sourcePath, 'Contents', 'Info.plist'))) {
    throw new Error(`HACL.app not found at ${sourcePath}`)
  }
  verifyAppSignature(sourcePath)

  const parent = dirname(targetPath)
  const name = basename(targetPath)
  const staging = join(parent, `.${name}.staging-${process.pid}`)
  const backup = join(parent, `.${name}.previous`)
  mkdirSync(parent, { recursive: true })
  copyAppBundle(sourcePath, staging)
  try {
    verifyAppSignature(staging)
    let backedUp = false
    if (existsSync(targetPath)) {
      rmSync(backup, { recursive: true, force: true })
      renameSync(targetPath, backup)
      backedUp = true
    }
    try {
      renameSync(staging, targetPath)
    } catch (error) {
      if (backedUp && !existsSync(targetPath) && existsSync(backup)) {
        renameSync(backup, targetPath)
      }
      throw error
    }
    return {
      target: targetPath,
      backup: backedUp ? backup : null,
      version: readBundleVersion(targetPath)
    }
  } catch (error) {
    rmSync(staging, { recursive: true, force: true })
    throw error
  }
}
