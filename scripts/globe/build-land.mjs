#!/usr/bin/env node
/* Cuts Natural Earth land polygons down to the part of the world the hero
 * globe shows, and stores them compactly in scripts/globe/land-50m.bin.
 *
 *   node scripts/globe/build-land.mjs <path to ne_50m_land.geojson>
 *
 * Source: Natural Earth 1:50m land (public domain),
 * https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_land.geojson
 * The GeoJSON is not in the repository; this file is.
 *
 * Format (little endian): Uint32 ring count, then per ring a Uint32 point
 * count followed by Int16 pairs: longitude, latitude, in hundredths of a degree.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const source = process.argv[2]
if (!source) {
  console.error('usage: node scripts/globe/build-land.mjs <ne_50m_land.geojson>')
  process.exit(1)
}

// The globe is centred on 70°E; nothing west of 40°W or east of 180° can be seen.
const WINDOW = { west: -40, east: 180, south: -60, north: 90 }

const collection = JSON.parse(readFileSync(source, 'utf8'))
const rings = []
for (const feature of collection.features) {
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates
  for (const polygon of polygons) {
    for (const ring of polygon) {
      let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity
      for (const [lon, lat] of ring) {
        west = Math.min(west, lon); east = Math.max(east, lon)
        south = Math.min(south, lat); north = Math.max(north, lat)
      }
      if (east < WINDOW.west || west > WINDOW.east || north < WINDOW.south || south > WINDOW.north) continue
      rings.push(ring)
    }
  }
}

const points = rings.reduce((sum, ring) => sum + ring.length, 0)
const out = Buffer.alloc(4 + rings.length * 4 + points * 4)
let at = out.writeUInt32LE(rings.length, 0)
for (const ring of rings) {
  at = out.writeUInt32LE(ring.length, at)
  for (const [lon, lat] of ring) {
    at = out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(lon * 100))), at)
    at = out.writeInt16LE(Math.round(lat * 100), at)
  }
}
const target = new URL('./land-50m.bin', import.meta.url)
writeFileSync(target, out)
console.log(`${rings.length} rings, ${points} points, ${(out.length / 1024).toFixed(0)} kB -> scripts/globe/land-50m.bin`)
