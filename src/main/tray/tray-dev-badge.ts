import { nativeImage, type NativeImage } from 'electron'

const DEV_BADGE_ROWS = ['##..###.#.#', '#.#.#...#.#', '#.#.##..#.#', '#.#.#...#.#', '##..###..#.']

/** Keep the DEV label beside the ears so the template stays legible at both scales. */
export function stampTrayDevBadge(base: NativeImage, scaleFactor = 1): NativeImage {
  const { width, height } = base.getSize()
  if (width <= 0 || height < DEV_BADGE_ROWS.length) {
    return base
  }

  const left = (DEV_BADGE_ROWS[0].length + 2) * scaleFactor
  const top = Math.floor((height - DEV_BADGE_ROWS.length) / 2) * scaleFactor
  const source = base.toBitmap({ scaleFactor })
  const sourceWidth = width * scaleFactor
  const pixelWidth = left + sourceWidth
  const pixelHeight = height * scaleFactor
  const bitmap = Buffer.alloc(pixelWidth * pixelHeight * 4)
  for (let y = 0; y < pixelHeight; y++) {
    const start = y * sourceWidth * 4
    source.copy(bitmap, (y * pixelWidth + left) * 4, start, start + sourceWidth * 4)
  }

  for (const [row, pattern] of DEV_BADGE_ROWS.entries()) {
    for (let col = 0; col < pattern.length; col++) {
      if (pattern[col] !== '#') {
        continue
      }
      for (let dy = 0; dy < scaleFactor; dy++) {
        for (let dx = 0; dx < scaleFactor; dx++) {
          const x = col * scaleFactor + dx
          const y = top + row * scaleFactor + dy
          bitmap[(y * pixelWidth + x) * 4 + 3] = 0xff
        }
      }
    }
  }
  return nativeImage.createFromBitmap(bitmap, { width: pixelWidth, height: pixelHeight })
}
