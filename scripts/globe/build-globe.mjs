#!/usr/bin/env node
/* Draws the hero globe: an orthographic view centred on 70°E with engraved
 * land (meridian hatching inside crisp coastlines), a graticule, and the
 * great-circle route Tunis → Luxembourg → Fukuoka.
 *
 *   node scripts/globe/build-globe.mjs
 *
 * Reads scripts/globe/land-50m.bin (see build-land.mjs) and writes
 *   data/globe/lines.generated.ts     the heavy line work, rendered on the server only
 *   data/globe/geometry.generated.ts  sizes, city positions and the route, used on both sides
 *
 * Two compositions: "wide" (the arch under the name, tablets sideways and up)
 * and "tall" (a quarter globe for phones and upright tablets). Colours are
 * not baked in: the page styles the paths, so one drawing serves both themes.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const RAD = Math.PI / 180
export const CITIES = {
  tunis: { lat: 36.81, lon: 10.18 },
  luxembourg: { lat: 49.61, lon: 6.13 },
  fukuoka: { lat: 33.59, lon: 130.4 },
}

/* cx, cy, R are in viewBox units. roll turns the picture about the line of sight. */
const VIEWS = {
  wide: { W: 1440, H: 520, R: 770, cx: 712, cy: 826, phi0: 5, lam0: 70, roll: 7, hatchStep: 1, grat: 15, tolerance: 0.34, sunAngle: -14, lift: 0.05 },
  tall: { W: 390, H: 330, R: 225, cx: 72, cy: 268, phi0: 5, lam0: 70, roll: -37, hatchStep: 2, grat: 15, tolerance: 0.2, sunAngle: 6, lift: 0.05 },
}

// ---------- land ----------
const readLand = () => {
  const buffer = readFileSync(new URL('./land-50m.bin', import.meta.url))
  const rings = []
  let at = 4
  for (let r = 0, count = buffer.readUInt32LE(0); r < count; r++) {
    const n = buffer.readUInt32LE(at); at += 4
    const ring = new Array(n)
    for (let i = 0; i < n; i++) {
      ring[i] = [buffer.readInt16LE(at) / 100, buffer.readInt16LE(at + 2) / 100]
      at += 4
    }
    rings.push(ring)
  }
  return rings
}

/* Latitudes where the meridian `lon` enters and leaves land (even-odd rule over all rings). */
const landSpans = (rings, lon) => {
  const crossings = []
  for (const ring of rings) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[i + 1]
      if ((x1 <= lon) === (x2 <= lon)) continue
      crossings.push(y1 + ((lon - x1) / (x2 - x1)) * (y2 - y1))
    }
  }
  crossings.sort((a, b) => a - b)
  const spans = []
  for (let i = 0; i + 1 < crossings.length; i += 2) spans.push([crossings[i], crossings[i + 1]])
  return spans
}

// ---------- geometry helpers ----------
const simplify = (points, tolerance) => {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = points[a], [bx, by] = points[b]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1
    let worst = 0, index = -1
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((points[i][0] - ax) * dy - (points[i][1] - ay) * dx) / len
      if (d > worst) { worst = d; index = i }
    }
    if (worst > tolerance && index > 0) { keep[index] = 1; stack.push([a, index], [index, b]) }
  }
  return points.filter((_, i) => keep[i])
}

/* Path data with relative moves, one decimal at most, no wasted characters. */
const num = (value) => {
  const text = (Math.round(value * 10) / 10).toString()
  return text.startsWith('0.') ? text.slice(1) : text.startsWith('-0.') ? `-${text.slice(2)}` : text
}
const join = (a, b) => (b.startsWith('-') ? a + b : `${a} ${b}`)
const pathOf = (points) => {
  if (points.length < 2) return ''
  let px = Math.round(points[0][0] * 10) / 10, py = Math.round(points[0][1] * 10) / 10
  let out = `M${join(num(px), num(py))}l`
  let first = true
  for (let i = 1; i < points.length; i++) {
    const x = Math.round(points[i][0] * 10) / 10, y = Math.round(points[i][1] * 10) / 10
    const dx = num(x - px), dy = num(y - py)
    if (dx === '0' && dy === '0') continue
    out += first ? join(dx, dy) : (dx.startsWith('-') ? '' : ' ') + join(dx, dy)
    first = false
    px = x; py = y
  }
  return first ? '' : out
}

const buildView = (name, view, rings) => {
  const { W, H, R, cx, cy, phi0, lam0, roll, hatchStep, grat, tolerance, lift } = view
  const p0 = phi0 * RAD, l0 = lam0 * RAD, cr = Math.cos(roll * RAD), sr = Math.sin(roll * RAD)
  const project = (lat, lon, height = 1) => {
    const la = lat * RAD, dl = lon * RAD - l0
    const x = Math.cos(la) * Math.sin(dl)
    const y = Math.cos(p0) * Math.sin(la) - Math.sin(p0) * Math.cos(la) * Math.cos(dl)
    const z = Math.sin(p0) * Math.sin(la) + Math.cos(p0) * Math.cos(la) * Math.cos(dl)
    return [cx + R * height * (x * cr - y * sr), cy - R * height * (x * sr + y * cr), z]
  }
  const margin = 12
  const visible = (p) => p[2] > 0.015 && p[0] > -margin && p[0] < W + margin && p[1] > -margin && p[1] < H + margin
  /* Splits a projected line into the parts that can be seen, each simplified. */
  const runs = (points, tol = tolerance, minLength = 0) => {
    let out = '', run = []
    const flush = () => {
      if (run.length > 1) {
        const line = simplify(run, tol)
        let length = 0
        for (let i = 1; i < line.length; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
        if (length >= minLength) out += pathOf(line)
      }
      run = []
    }
    for (const point of points) {
      if (point && visible(point)) run.push(point)
      else flush()
    }
    flush()
    return out
  }

  // Graticule: thin reference lines every `grat` degrees.
  let graticule = ''
  for (let lon = -180; lon < 180; lon += grat) {
    const line = []
    for (let lat = -80; lat <= 85; lat += 2.5) line.push(project(lat, lon))
    graticule += runs(line, 0.25)
  }
  for (let lat = -75; lat <= 75; lat += grat) {
    const line = []
    for (let lon = -180; lon <= 180; lon += 2.5) line.push(project(lat, lon))
    graticule += runs(line, 0.25)
  }

  // Coastlines from the land rings. Specks under a pixel and a half are left out.
  let coast = ''
  for (const ring of rings) {
    const projected = ring.map(([lon, lat]) => project(lat, lon))
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const p of projected) {
      if (p[2] <= 0) continue
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1])
    }
    if (maxX - minX < 1.5 && maxY - minY < 1.5) continue
    coast += runs(projected, tolerance, 1.2)
  }

  // Land hatching along the meridians, thinned towards the pole so the tone stays even.
  let hatch = ''
  const steps = Math.round(200 / hatchStep)
  for (let i = 0; i <= steps; i++) {
    const lon = lam0 - 100 + i * hatchStep
    const index = Math.round(lon / hatchStep)
    const top = index % 4 === 0 ? 84 : index % 2 === 0 ? 73.7 : 56.6
    for (const [south, north] of landSpans(rings, lon + 0.0137)) {
      const from = Math.max(south, -42), to = Math.min(north, top)
      if (to - from < 0.12) continue
      const line = []
      const n = Math.max(1, Math.ceil((to - from) / 1.5))
      for (let k = 0; k <= n; k++) line.push(project(from + ((to - from) * k) / n, lon))
      hatch += runs(line, 0.22, 1.4)
    }
  }

  // The route: great-circle arcs lifted a little off the surface.
  const unit = (c) => [Math.cos(c.lat * RAD) * Math.cos(c.lon * RAD), Math.cos(c.lat * RAD) * Math.sin(c.lon * RAD), Math.sin(c.lat * RAD)]
  const arc = (A, B, height, n = 96) => {
    const a = unit(A), b = unit(B)
    const w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2])
    const points = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w)
      const v = [a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2]
      points.push(project(Math.asin(v[2]) / RAD, Math.atan2(v[1], v[0]) / RAD, 1 + height * Math.sin(Math.PI * t)))
    }
    return points
  }
  const full = (points) => pathOf(simplify(points, 0.08))
  const round = (n) => Math.round(n * 10) / 10
  const cities = Object.fromEntries(Object.entries(CITIES).map(([key, c]) => {
    const p = project(c.lat, c.lon)
    return [key, [round(p[0]), round(p[1])]]
  }))
  const sun = [round(cx + R * Math.cos(view.sunAngle * RAD)), round(cy + R * Math.sin(view.sunAngle * RAD))]

  return {
    lines: { graticule, hatch, coast },
    geometry: {
      width: W, height: H, radius: R, centre: [cx, cy], sun, cities,
      legs: {
        first: full(arc(CITIES.tunis, CITIES.luxembourg, lift * 0.25, 24)),
        second: full(arc(CITIES.luxembourg, CITIES.fukuoka, lift)),
        // Both legs as one line, for the light that travels the whole route.
        whole: full([...arc(CITIES.tunis, CITIES.luxembourg, lift * 0.25, 24), ...arc(CITIES.luxembourg, CITIES.fukuoka, lift).slice(1)]),
        ground: full(arc(CITIES.luxembourg, CITIES.fukuoka, 0)),
      },
    },
  }
}

const rings = readLand()
const built = Object.fromEntries(Object.entries(VIEWS).map(([name, view]) => [name, buildView(name, view, rings)]))

const header = '/* Generated by scripts/globe/build-globe.mjs from Natural Earth 1:50m land (public domain). Do not edit. */\n'
mkdirSync(new URL('../../data/globe/', import.meta.url), { recursive: true })
writeFileSync(
  new URL('../../data/globe/lines.generated.ts', import.meta.url),
  `${header}export interface GlobeLines { graticule: string; hatch: string; coast: string }\n` +
    `export const GLOBE_LINES: Record<'wide' | 'tall', GlobeLines> = ${JSON.stringify(Object.fromEntries(Object.entries(built).map(([k, v]) => [k, v.lines])))}\n`,
)
writeFileSync(
  new URL('../../data/globe/geometry.generated.ts', import.meta.url),
  `${header}export type GlobeCity = 'tunis' | 'luxembourg' | 'fukuoka'\n` +
    'export interface GlobeGeometry {\n  width: number\n  height: number\n  radius: number\n  centre: [number, number]\n  sun: [number, number]\n  cities: Record<GlobeCity, [number, number]>\n  legs: { first: string; second: string; whole: string; ground: string }\n}\n' +
    `export const GLOBE_GEOMETRY: Record<'wide' | 'tall', GlobeGeometry> = ${JSON.stringify(Object.fromEntries(Object.entries(built).map(([k, v]) => [k, v.geometry])), null, 2)}\n`,
)

for (const [name, { lines }] of Object.entries(built)) {
  const text = lines.graticule + lines.hatch + lines.coast
  const size = (value) => `${(gzipSync(value, { level: 9 }).length / 1024).toFixed(1)} kB`
  console.log(`${name}: graticule ${size(lines.graticule)}, hatch ${size(lines.hatch)}, coast ${size(lines.coast)}, together ${size(text)} gzipped (${(text.length / 1024).toFixed(0)} kB raw)`)
}
