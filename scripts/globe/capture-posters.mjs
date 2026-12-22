#!/usr/bin/env node
/* Renders the still pictures of the hero globe (public/globe/poster-*.webp)
 * from the live scene, so the picture and the scene always match.
 *
 * Usage: start the dev server (npx nuxt dev --port 3131 --no-fork), then
 *   node scripts/globe/capture-posters.mjs [http://localhost:3131]
 * Needs `cwebp` on the PATH (brew install webp). Run it again after changing
 * utils/globe/scene.ts or public/globe/land.bin. */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const origin = process.argv[2] ?? 'http://localhost:3131'
/* Tall matches the hero card on wide screens (1 : 1.06); wide is the strip
 * shown when the hero stacks (16 : 9, cropped from the top when wider). */
const SHAPES = { tall: [860, 912], wide: [1120, 630] }

const launch = async () => {
  try {
    return await chromium.launch()
  } catch (error) {
    if (!/Executable doesn't exist/.test(String(error))) throw error
    return chromium.launch({ channel: 'chrome' })
  }
}

const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.route(/umami/, (route) => route.abort())
  await page.goto(origin, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => Boolean(window.__heroGlobe), null, { timeout: 30000 })
  mkdirSync('output/globe', { recursive: true })
  for (const [shape, [width, height]] of Object.entries(SHAPES)) {
    for (const tone of ['light', 'dark']) {
      const data = await page.evaluate(
        ([w, h, dark]) => window.__heroGlobe.snapshot(w, h, dark),
        [width, height, tone === 'dark'],
      )
      const png = `output/globe/poster-${shape}-${tone}.png`
      const webp = `public/globe/poster-${shape}-${tone}.webp`
      writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'))
      execFileSync('cwebp', ['-quiet', '-q', '62', '-alpha_q', '90', '-m', '6', png, '-o', webp])
      console.log(`${webp} (${width}x${height})`)
    }
  }
} finally {
  await browser.close()
}
