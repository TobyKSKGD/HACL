const { copyFileSync, readFileSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { PNG } = require('pngjs')

const root = resolve(__dirname, '../..')
function copy(file, destination) {
  copyFileSync(resolve(__dirname, 'hacl', file), resolve(root, destination))
}

copy('hacl.icns', 'resources/build/icon.icns')
copy('hacl.ico', 'resources/build/icon.ico')
copy('hacl-1024.png', 'resources/build/icon.png')
copy('hacl-256.png', 'resources/icon.png')
copy('hacl.svg', 'resources/logo.svg')
copy('hacl.ico', 'docs/site/public/docs/favicon.ico')
copy('hacl.svg', 'docs/site/public/docs/logo.svg')
copy('hacl-64.png', 'mobile/assets/favicon.png')
copy('hacl-512.png', 'mobile/assets/splash-icon.png')

// Use the white mouse as an alpha mask. A solid tile would hide its face in template icons.
const source = PNG.sync.read(readFileSync(resolve(__dirname, 'hacl/hacl-1024.png')))
if (source.width !== 1024 || source.height !== 1024) {
  throw new Error('Expected a 1024px HACL icon')
}

function writeMask(file, width, height, side, ink, opaque = false) {
  const image = new PNG({ width, height })
  const scale = source.width / side
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const left = Math.round((x - (width - side) / 2) * scale)
      const top = Math.round((y - (height - side) / 2) * scale)
      const right = Math.round((x + 1 - (width - side) / 2) * scale)
      const bottom = Math.round((y + 1 - (height - side) / 2) * scale)
      let coverage = 0
      for (let sy = Math.max(0, top); sy < Math.min(source.height, bottom); sy++) {
        for (let sx = Math.max(0, left); sx < Math.min(source.width, right); sx++) {
          const pos = (sy * source.width + sx) * 4
          // Remove near-black tile noise before downsampling, preserving antialiased edges.
          const brightness = (source.data[pos] * source.data[pos + 3]) / 255
          coverage += 255 * Math.min(1, Math.max(0, (brightness - 12) / 231))
        }
      }
      const alpha = Math.round(coverage / ((right - left) * (bottom - top)))
      const offset = (y * width + x) * 4
      image.data.fill(opaque ? alpha : ink, offset, offset + 3)
      image.data[offset + 3] = opaque ? 255 : alpha
    }
  }
  writeFileSync(resolve(root, file), PNG.sync.write(image, { colorType: opaque ? 2 : 6 }))
}

writeMask('resources/tray/hacl-menu-barTemplate.png', 22, 16, 24, 0)
writeMask('resources/tray/hacl-menu-barTemplate@2x.png', 44, 32, 48, 0)
writeMask('mobile/assets/notification-icon.png', 56, 56, 64, 255)
writeMask('mobile/assets/adaptive-icon.png', 1024, 1024, 704, 255)
writeMask('mobile/assets/icon.png', 1024, 1024, 1024, 255, true)
