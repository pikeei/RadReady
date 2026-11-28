/**
 * Draws RadReady's icon: an ink tile with the wordmark's serif "R" in paper white and a short
 * amber bar beneath it, the same amber as the active-tab underline in the header.
 *
 *   npm run icon
 *
 * Writes build/icon.png (512 px; the desktop app's icon, and the website's large icon),
 * build/favicon-32.png (the browser tab) and build/apple-touch-icon.png (180 px, home screens).
 * Drawn in code so it can be changed without an image editor.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'

const INK = '#16150f'
const PAPER = '#f4f1ea'
const AMBER = '#f2b705'

GlobalFonts.registerFromPath(
  'node_modules/@fontsource/newsreader/files/newsreader-latin-600-normal.woff2',
  'Newsreader'
)

/**
 * Draws the mark at `size` px. `rounded` gives the tile rounded corners (iOS rounds home-screen
 * icons itself, so that one is drawn square). Small sizes get a heavier bar so it survives.
 */
function draw(size: number, rounded = true): Buffer {
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')
  const u = size / 512

  // The tile.
  ctx.fillStyle = INK
  if (rounded) {
    const r = 112 * u
    ctx.beginPath()
    ctx.moveTo(r, 0)
    ctx.arcTo(size, 0, size, size, r)
    ctx.arcTo(size, size, 0, size, r)
    ctx.arcTo(0, size, 0, 0, r)
    ctx.arcTo(0, 0, size, 0, r)
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.fillRect(0, 0, size, size)
  }

  // The R, centred on its ink, sitting a little high to leave room for the bar.
  ctx.fillStyle = PAPER
  // Tiny sizes (the browser tab) get a bigger letter so it stays legible.
  ctx.font = `600 ${(size < 64 ? 400 : 340) * u}px Newsreader`
  ctx.textBaseline = 'alphabetic'
  const m = ctx.measureText('R')
  const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
  const inkHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
  const x = (size - inkWidth) / 2 + m.actualBoundingBoxLeft
  const top = size * 0.43 - inkHeight / 2
  ctx.fillText('R', x, top + m.actualBoundingBoxAscent)

  // The amber bar, as wide as the letter's stem-to-leg span, under it.
  const barHeight = Math.max(size < 64 ? 3 : 2, 26 * u)
  const barWidth = inkWidth * 0.62
  const barY = top + inkHeight + (size < 64 ? 30 : 42) * u
  ctx.fillStyle = AMBER
  ctx.fillRect(Math.round((size - barWidth) / 2), Math.round(barY), Math.round(barWidth), Math.round(barHeight))

  return canvas.toBuffer('image/png')
}

mkdirSync('build', { recursive: true })
writeFileSync('build/icon.png', draw(512))
writeFileSync('build/favicon-32.png', draw(32))
writeFileSync('build/apple-touch-icon.png', draw(180, false))
console.log('Wrote build/icon.png, build/favicon-32.png and build/apple-touch-icon.png')
