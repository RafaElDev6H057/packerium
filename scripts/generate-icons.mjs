/**
 * Genera los íconos PNG de la PWA sin dependencias externas.
 * Uso: npm run icons
 *
 * Dibuja una caja/paquete sobre fondo azul noche y escribe:
 *   public/icon-192.png, public/icon-512.png,
 *   public/maskable-512.png, public/apple-touch-icon.png
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = join(projectRoot, 'public')

const BACKGROUND = [15, 23, 42]
const TOP_FACE = [125, 211, 252]
const LEFT_FACE = [56, 189, 248]
const RIGHT_FACE = [14, 165, 233]

const SUPERSAMPLE = 4

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

function encodePng(width, height, rgba) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // profundidad de bits
  header[9] = 6 // RGBA

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0 // filtro "none"
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function fill(pixels, color) {
  for (let offset = 0; offset < pixels.length; offset += 4) {
    pixels[offset] = color[0]
    pixels[offset + 1] = color[1]
    pixels[offset + 2] = color[2]
    pixels[offset + 3] = 255
  }
}

function fillRect(pixels, size, rect, color) {
  const left = Math.max(0, Math.round(rect.left))
  const right = Math.min(size, Math.round(rect.right))
  const top = Math.max(0, Math.round(rect.top))
  const bottom = Math.min(size, Math.round(rect.bottom))

  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const offset = (y * size + x) * 4
      pixels[offset] = color[0]
      pixels[offset + 1] = color[1]
      pixels[offset + 2] = color[2]
      pixels[offset + 3] = 255
    }
  }
}

function fillPolygon(pixels, size, points, color) {
  const minY = Math.max(0, Math.floor(Math.min(...points.map((point) => point.y))))
  const maxY = Math.min(size, Math.ceil(Math.max(...points.map((point) => point.y))))

  for (let y = minY; y < maxY; y += 1) {
    const scanY = y + 0.5
    const crossings = []

    for (let index = 0; index < points.length; index += 1) {
      const current = points[index]
      const next = points[(index + 1) % points.length]
      const crosses = (current.y <= scanY && next.y > scanY) || (next.y <= scanY && current.y > scanY)
      if (crosses) {
        crossings.push(current.x + ((scanY - current.y) * (next.x - current.x)) / (next.y - current.y))
      }
    }

    crossings.sort((a, b) => a - b)
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      fillRect(
        pixels,
        size,
        { left: crossings[index], right: crossings[index + 1], top: y, bottom: y + 1 },
        color,
      )
    }
  }
}

function renderIcon(size, contentScale) {
  const big = size * SUPERSAMPLE
  const pixels = Buffer.alloc(big * big * 4)
  fill(pixels, BACKGROUND)

  const scale = (big / 512) * contentScale
  const centerX = big / 2
  const centerY = big / 2
  const point = (x, y) => ({
    x: centerX + (x - 256) * scale,
    y: centerY + (y - 256) * scale,
  })

  // Caja isométrica: tapa superior y dos caras frontales.
  fillPolygon(
    pixels,
    big,
    [point(256, 112), point(416, 200), point(256, 288), point(96, 200)],
    TOP_FACE,
  )
  fillPolygon(
    pixels,
    big,
    [point(96, 200), point(256, 288), point(256, 488), point(96, 400)],
    LEFT_FACE,
  )
  fillPolygon(
    pixels,
    big,
    [point(256, 288), point(416, 200), point(416, 400), point(256, 488)],
    RIGHT_FACE,
  )

  return downsample(pixels, big, size)
}

function downsample(pixels, big, target) {
  const ratio = big / target
  const output = Buffer.alloc(target * target * 4)

  for (let y = 0; y < target; y += 1) {
    for (let x = 0; x < target; x += 1) {
      let red = 0
      let green = 0
      let blue = 0
      let alpha = 0
      let count = 0

      const startY = Math.floor(y * ratio)
      const endY = Math.floor((y + 1) * ratio)
      const startX = Math.floor(x * ratio)
      const endX = Math.floor((x + 1) * ratio)

      for (let sourceY = startY; sourceY < endY; sourceY += 1) {
        for (let sourceX = startX; sourceX < endX; sourceX += 1) {
          const offset = (sourceY * big + sourceX) * 4
          red += pixels[offset]
          green += pixels[offset + 1]
          blue += pixels[offset + 2]
          alpha += pixels[offset + 3]
          count += 1
        }
      }

      const offset = (y * target + x) * 4
      output[offset] = Math.round(red / count)
      output[offset + 1] = Math.round(green / count)
      output[offset + 2] = Math.round(blue / count)
      output[offset + 3] = Math.round(alpha / count)
    }
  }

  return output
}

const icons = [
  { file: 'icon-192.png', size: 192, contentScale: 1 },
  { file: 'icon-512.png', size: 512, contentScale: 1 },
  { file: 'maskable-512.png', size: 512, contentScale: 0.8 },
  { file: 'apple-touch-icon.png', size: 180, contentScale: 0.95 },
]

mkdirSync(outputDir, { recursive: true })

for (const icon of icons) {
  const png = encodePng(
    icon.size,
    icon.size,
    renderIcon(icon.size, icon.contentScale),
  )
  writeFileSync(join(outputDir, icon.file), png)
  console.log(`✓ public/${icon.file} (${icon.size}×${icon.size})`)
}
