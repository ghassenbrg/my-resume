/* Hero globe: an atlas-style dotted globe with the Tunis -> Luxembourg ->
 * Fukuoka route. Plain three.js, unlit shaders, about nine draw calls.
 *
 * This module is only ever loaded with a dynamic import (see
 * components/hero/HeroGlobe.vue), so three.js stays out of the first load.
 * It is decoration: every fact it shows is also in the page text. */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Points,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'

export type GlobeCity = 'tunis' | 'luxembourg' | 'fukuoka'

export interface GlobeLabel {
  city: GlobeCity
  /** CSS pixels from the top-left corner of the canvas. */
  x: number
  y: number
  visible: boolean
}

export interface GlobeOptions {
  canvas: HTMLCanvasElement
  /** Contents of /globe/land.bin: Int16 latitude/longitude pairs, in hundredths of a degree. */
  land: ArrayBuffer
  dark: boolean
  /** Draw one resting frame and never animate (reduced motion). */
  still: boolean
  onLabels: (labels: GlobeLabel[]) => void
  onContextLost: () => void
}

export interface GlobeHandle {
  resize: (width: number, height: number) => void
  setTheme: (dark: boolean) => void
  /** Pointer position over the hero, each axis from -1 to 1. */
  setPointer: (x: number, y: number) => void
  /** How far the hero has scrolled away, from 0 to 1. */
  setScroll: (progress: number) => void
  dragBy: (radians: number) => void
  dragEnd: () => void
  /** Turns the globe to face one city and marks it; null returns to the overview. */
  focusCity: (city: GlobeCity | null) => void
  setRunning: (running: boolean) => void
  /** Renders the resting pose at a given size and returns it as a PNG data URL. */
  snapshot: (width: number, height: number, dark: boolean) => string
  dispose: () => void
}

const CITIES: Record<GlobeCity, [number, number]> = {
  tunis: [36.81, 10.18],
  luxembourg: [49.61, 6.13],
  fukuoka: [33.59, 130.4],
}

/* Resting pose: the point of the globe that faces the viewer. */
const REST_LATITUDE = 27
const REST_LONGITUDE = 68
/* Latitude faced when the card is a wide strip. */
const WIDE_LATITUDE = 13

/* Sea, land and one colour per city (the same hues the page uses for the
 * three places): Tunis blue, Luxembourg green, Fukuoka vermilion. */
const PALETTES = {
  light: {
    fill: '#eef4f5',
    rim: '#bfd6dc',
    graticule: '#b9ced3',
    land: '#2c5560',
    tunis: '#2b5fa9',
    luxembourg: '#0f6a5d',
    fukuoka: '#c8472b',
    gold: '#c98a14',
  },
  dark: {
    fill: '#0f1a27',
    rim: '#24415c',
    graticule: '#2a4258',
    land: '#9cc4cc',
    tunis: '#8ab4f8',
    luxembourg: '#62d1c0',
    fukuoka: '#ff9478',
    gold: '#f2b84b',
  },
} as const
type PaletteKey = keyof (typeof PALETTES)['light']
const PALETTE_KEYS = Object.keys(PALETTES.light) as PaletteKey[]

const radians = (degrees: number) => (degrees * Math.PI) / 180
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

const onSphere = (latitude: number, longitude: number, radius = 1) => {
  const phi = radians(latitude)
  const lambda = radians(longitude)
  return new Vector3(
    radius * Math.cos(phi) * Math.sin(lambda),
    radius * Math.sin(phi),
    radius * Math.cos(phi) * Math.cos(lambda),
  )
}

/* Great-circle arc between two cities, lifted off the surface in the middle. */
const arc = (from: GlobeCity, to: GlobeCity, lift: number) => {
  const start = onSphere(...CITIES[from])
  const end = onSphere(...CITIES[to])
  const angle = start.angleTo(end)
  const points: Vector3[] = []
  const steps = Math.max(12, Math.ceil(angle * 40))
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps
    const point = start
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle) / Math.sin(angle))
      .add(end.clone().multiplyScalar(Math.sin(t * angle) / Math.sin(angle)))
    points.push(point.multiplyScalar(1.006 + Math.sin(Math.PI * t) * lift))
  }
  return new CatmullRomCurve3(points)
}

const OUTPUT = '#include <colorspace_fragment>'

const bodyMaterial = () =>
  new ShaderMaterial({
    uniforms: { uFill: { value: new Color() }, uRim: { value: new Color() } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFill;
      uniform vec3 uRim;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec3 normal = normalize(vNormal);
        float facing = max(dot(normal, normalize(vView)), 0.0);
        float rim = pow(1.0 - facing, 2.6);
        // A soft key light from the upper left, like a lit paper sphere.
        float shade = smoothstep(0.35, -0.85, dot(normal, normalize(vec3(-0.55, 0.62, 0.56))));
        vec3 color = mix(uFill, uRim, clamp(rim * 0.9 + shade * 0.5, 0.0, 1.0));
        gl_FragColor = vec4(color, 1.0);
        ${OUTPUT}
      }`,
  })

/* Round dots that keep a fixed size on screen and fade as they turn away. */
const dotMaterial = (ring: boolean) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new Color() },
      uFill: { value: new Color() },
      uSize: { value: 2 },
      uOpacity: { value: 1 },
      uRing: { value: ring ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uSize;
      varying float vFacing;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFacing = dot(normalize(normalMatrix * normalize(position)), normalize(-mv.xyz));
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uFill;
      uniform float uOpacity;
      uniform float uRing;
      varying float vFacing;
      void main() {
        float distance = length(gl_PointCoord - 0.5);
        float alpha = (1.0 - smoothstep(0.4, 0.5, distance)) * smoothstep(0.03, 0.32, vFacing) * uOpacity;
        if (alpha < 0.01) discard;
        vec3 color = mix(uColor, mix(uFill, uColor, smoothstep(0.2, 0.28, distance)), uRing);
        gl_FragColor = vec4(color, alpha);
        ${OUTPUT}
      }`,
  })

/* The route line, shaded from one city's colour to the next; a short gold
 * tail follows the travelling dot. */
const routeMaterial = () =>
  new ShaderMaterial({
    uniforms: {
      uFrom: { value: new Color() },
      uTo: { value: new Color() },
      uGold: { value: new Color() },
      uHead: { value: -1 },
    },
    vertexShader: /* glsl */ `
      varying float vAlong;
      void main() {
        vAlong = uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFrom;
      uniform vec3 uTo;
      uniform vec3 uGold;
      uniform float uHead;
      varying float vAlong;
      void main() {
        float behind = uHead - vAlong;
        float tail = step(0.0, behind) * (1.0 - smoothstep(0.0, 0.3, behind)) * step(0.0, uHead) * step(uHead, 1.0);
        vec3 line = mix(uFrom, uTo, smoothstep(0.08, 0.92, vAlong));
        gl_FragColor = vec4(mix(line, uGold, tail), 1.0);
        ${OUTPUT}
      }`,
  })

const graticuleGeometry = () => {
  const positions: number[] = []
  const push = (a: Vector3, b: Vector3) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z)
  const step = 3
  for (let longitude = -180; longitude < 180; longitude += 30) {
    for (let latitude = -84; latitude < 84; latitude += step) {
      push(onSphere(latitude, longitude, 1.001), onSphere(latitude + step, longitude, 1.001))
    }
  }
  for (let latitude = -60; latitude <= 60; latitude += 30) {
    for (let longitude = -180; longitude < 180; longitude += step) {
      push(onSphere(latitude, longitude, 1.001), onSphere(latitude, longitude + step, 1.001))
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  return geometry
}

const landGeometry = (land: ArrayBuffer) => {
  const pairs = new Int16Array(land.slice(0, land.byteLength - (land.byteLength % 4)))
  const positions = new Float32Array((pairs.length / 2) * 3)
  for (let index = 0; index < pairs.length / 2; index += 1) {
    onSphere(pairs[index * 2] / 100, pairs[index * 2 + 1] / 100, 1.003).toArray(positions, index * 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  return geometry
}

const singlePoint = (position: Vector3) => {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position.toArray()), 3))
  return geometry
}

export function createGlobe(options: GlobeOptions): GlobeHandle {
  const { canvas } = options
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  /* A distant camera with a narrow lens keeps the globe close to a flat map. */
  const CAMERA_DISTANCE = 6
  const camera = new PerspectiveCamera(22, 1, CAMERA_DISTANCE - 1.6, CAMERA_DISTANCE + 1.6)
  camera.position.set(0, 0, CAMERA_DISTANCE)
  const tilt = new Group()
  const globe = new Group()
  tilt.add(globe)
  scene.add(tilt)

  const disposables: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item)
    return item
  }

  /* --- Objects --- */
  const body = bodyMaterial()
  globe.add(new Mesh(track(new SphereGeometry(1, 72, 48)), track(body)))

  const graticule = track(new LineBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }))
  globe.add(new LineSegments(track(graticuleGeometry()), graticule))

  const land = track(dotMaterial(false))
  land.uniforms.uOpacity.value = 0.72
  globe.add(new Points(track(landGeometry(options.land)), land))

  const legs = [arc('tunis', 'luxembourg', 0.035), arc('luxembourg', 'fukuoka', 0.13)]
  const routes = legs.map((curve, index) => {
    const material = track(routeMaterial())
    globe.add(new Mesh(track(new TubeGeometry(curve, index === 0 ? 24 : 96, 0.0058, 6, false)), material))
    return material
  })

  const cityKeys = Object.keys(CITIES) as GlobeCity[]
  const cityPositions = Object.fromEntries(
    cityKeys.map((city) => [city, onSphere(...CITIES[city], 1.008)]),
  ) as Record<GlobeCity, Vector3>
  const markers = Object.fromEntries(
    cityKeys.map((city) => {
      const material = track(dotMaterial(city !== 'fukuoka'))
      const points = new Points(track(singlePoint(cityPositions[city])), material)
      points.renderOrder = 2
      globe.add(points)
      return [city, material]
    }),
  ) as Record<GlobeCity, ShaderMaterial>

  const traveller = track(dotMaterial(false))
  const travellerGeometry = track(singlePoint(cityPositions.tunis))
  const travellerPoints = new Points(travellerGeometry, traveller)
  travellerPoints.renderOrder = 3
  travellerPoints.frustumCulled = false
  globe.add(travellerPoints)

  const pulseMaterial = track(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uColor: { value: new Color() }, uOpacity: { value: 0 } },
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          gl_FragColor = vec4(uColor, uOpacity);
          ${OUTPUT}
        }`,
    }),
  )
  const pulse = new Mesh(track(new RingGeometry(0.026, 0.031, 48)), pulseMaterial)
  pulse.position.copy(cityPositions.fukuoka)
  pulse.lookAt(cityPositions.fukuoka.clone().multiplyScalar(2))
  globe.add(pulse)

  /* The city that carries the ripple: the selected one, else the current one. */
  let marked: GlobeCity = 'fukuoka'
  const placePulse = () => {
    pulse.position.copy(cityPositions[marked])
    pulse.lookAt(cityPositions[marked].clone().multiplyScalar(2))
    pulseMaterial.uniforms.uColor.value.copy(markers[marked].uniforms.uColor.value)
  }

  /* --- Theme --- */
  const colorTargets: Record<PaletteKey, { value: Color }[]> = {
    fill: [body.uniforms.uFill, ...cityKeys.map((city) => markers[city].uniforms.uFill)],
    rim: [body.uniforms.uRim],
    graticule: [{ value: graticule.color }],
    land: [land.uniforms.uColor],
    tunis: [markers.tunis.uniforms.uColor, routes[0].uniforms.uFrom],
    luxembourg: [markers.luxembourg.uniforms.uColor, routes[0].uniforms.uTo, routes[1].uniforms.uFrom],
    fukuoka: [markers.fukuoka.uniforms.uColor, routes[1].uniforms.uTo],
    gold: [...routes.map((material) => material.uniforms.uGold), traveller.uniforms.uColor],
  }
  const palette = {
    from: PALETTES[options.dark ? 'dark' : 'light'],
    to: PALETTES[options.dark ? 'dark' : 'light'],
    mix: 1,
  }
  const scratch = { a: new Color(), b: new Color() }
  const applyPalette = () => {
    for (const key of PALETTE_KEYS) {
      scratch.a.set(palette.from[key])
      scratch.b.set(palette.to[key])
      scratch.a.lerp(scratch.b, palette.mix)
      for (const target of colorTargets[key]) target.value.copy(scratch.a)
    }
    pulseMaterial.uniforms.uColor.value.copy(markers[marked].uniforms.uColor.value)
    graticule.opacity = palette.to === PALETTES.dark ? 0.6 : 0.55
  }
  applyPalette()

  /* --- Size and framing --- */
  const rest = { yaw: -radians(REST_LONGITUDE), pitch: radians(REST_LATITUDE) }
  const size = { width: 1, height: 1, pixelRatio: 1, globeRadiusPx: 1 }
  const frame = (width: number, height: number, pixelRatio: number) => {
    size.width = Math.max(1, width)
    size.height = Math.max(1, height)
    size.pixelRatio = pixelRatio
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(size.width, size.height, false)
    const aspect = size.width / size.height
    camera.aspect = aspect
    /* A tall or square card shows the whole globe. A wide strip shows its
     * upper part like a horizon, seen from a lower latitude so the route
     * stays inside. Both are anchored the way the still picture is cropped. */
    const wide = aspect > 1.3
    const halfHeight = (wide ? 0.95 : 1.05) / aspect
    camera.fov = (Math.atan(halfHeight / CAMERA_DISTANCE) * 360) / Math.PI
    camera.updateProjectionMatrix()
    tilt.position.y = wide ? halfHeight - 1.08 : 0
    rest.pitch = radians(wide ? WIDE_LATITUDE : REST_LATITUDE)
    motion.wide = wide
    size.globeRadiusPx = size.height / 2 / halfHeight
    const dot = clamp(size.globeRadiusPx * 0.0122, 1.4, 4) * pixelRatio
    land.uniforms.uSize.value = dot
    const marker = clamp(size.globeRadiusPx * 0.05, 7, 12) * pixelRatio
    for (const city of cityKeys) markers[city].uniforms.uSize.value = marker
    traveller.uniforms.uSize.value = marker * 0.62
  }

  /* --- Motion state --- */
  const motion = {
    yaw: rest.yaw,
    pitch: rest.pitch,
    pointerX: 0,
    pointerY: 0,
    scroll: 0,
    drag: 0,
    dragging: false,
    dragReleasedAt: -Infinity,
    focus: null as GlobeCity | null,
    wide: false,
  }
  /* Pose that puts a city in the middle of the card. The wide strip keeps its
   * horizon tilt and only turns. */
  const facing = (city: GlobeCity) => ({
    yaw: -radians(CITIES[city][1]),
    pitch: motion.wide ? rest.pitch : radians(CITIES[city][0] * 0.72),
  })
  let running = false
  let disposed = false
  let frameId = 0
  let clock = 0
  let lastTime = 0
  let lastRender = 0
  let journeyStart = 0.6
  let themeStart = -Infinity

  /* Seconds: leg one, pause, leg two, then the cycle rests before repeating. */
  const JOURNEY = { first: 0.8, pause: 0.3, second: 1.7, rest: 7.5 }
  const TICK = 0.36
  const tick = (since: number) => (since >= 0 && since <= TICK ? 1 + 0.38 * Math.sin((Math.PI * since) / TICK) : 1)

  const travellerPosition = new Vector3()
  const setTraveller = (leg: number, t: number, opacity: number) => {
    legs[leg].getPointAt(clamp(t, 0, 1), travellerPosition)
    travellerGeometry.attributes.position.setXYZ(0, travellerPosition.x, travellerPosition.y, travellerPosition.z)
    travellerGeometry.attributes.position.needsUpdate = true
    traveller.uniforms.uOpacity.value = opacity
  }

  const world = new Vector3()
  const normal = new Vector3()
  const toCamera = new Vector3()
  const labels: GlobeLabel[] = cityKeys.map((city) => ({ city, x: 0, y: 0, visible: false }))
  const reportLabels = () => {
    scene.updateMatrixWorld()
    labels.forEach((label) => {
      world.copy(cityPositions[label.city]).applyMatrix4(globe.matrixWorld)
      normal.copy(world).normalize()
      toCamera.copy(camera.position).sub(world).normalize()
      const facing = normal.dot(toCamera)
      world.project(camera)
      label.x = ((world.x + 1) / 2) * size.width
      label.y = ((1 - world.y) / 2) * size.height
      label.visible =
        facing > 0.22 && label.x > 8 && label.x < size.width - 8 && label.y > 8 && label.y < size.height - 8
    })
    options.onLabels(labels)
  }

  const pose = (yaw: number, pitch: number) => {
    globe.rotation.y = yaw
    tilt.rotation.x = pitch
  }

  const drawStill = () => {
    const target = motion.focus ? facing(motion.focus) : rest
    motion.yaw = target.yaw
    motion.pitch = target.pitch
    pose(target.yaw, target.pitch)
    routes.forEach((material) => (material.uniforms.uHead.value = -1))
    setTraveller(1, 1, 0)
    for (const city of cityKeys) {
      markers[city].uniforms.uSize.value =
        clamp(size.globeRadiusPx * 0.05, 7, 12) * size.pixelRatio * (city === motion.focus ? 1.35 : 1)
    }
    pulse.scale.setScalar(1.5)
    pulseMaterial.uniforms.uOpacity.value = 0.34
    renderer.render(scene, camera)
    reportLabels()
  }

  const update = (time: number) => {
    const delta = Math.min(0.1, (time - lastTime) / 1000 || 0)
    lastTime = time
    clock += delta

    /* Theme cross-fade. */
    if (palette.mix < 1) {
      palette.mix = clamp((clock - themeStart) / 0.3, 0, 1)
      applyPalette()
    }

    /* Travelling dot along the two legs. */
    const cycle = JOURNEY.first + JOURNEY.pause + JOURNEY.second + JOURNEY.rest
    if (clock - journeyStart > cycle) journeyStart = clock
    const since = clock - journeyStart
    const secondStart = JOURNEY.first + JOURNEY.pause
    const arrival = secondStart + JOURNEY.second
    let travelling = false
    routes[0].uniforms.uHead.value = -1
    routes[1].uniforms.uHead.value = -1
    if (since < 0) {
      setTraveller(0, 0, 0)
    } else if (since < JOURNEY.first) {
      const t = easeInOut(since / JOURNEY.first)
      setTraveller(0, t, 1)
      routes[0].uniforms.uHead.value = t
      travelling = true
    } else if (since < secondStart) {
      setTraveller(0, 1, 1)
      travelling = true
    } else if (since < arrival) {
      const t = easeInOut((since - secondStart) / JOURNEY.second)
      setTraveller(1, t, 1)
      routes[1].uniforms.uHead.value = t
      travelling = true
    } else {
      setTraveller(1, 1, clamp(1 - (since - arrival) / 0.5, 0, 1))
    }
    const marker = clamp(size.globeRadiusPx * 0.05, 7, 12) * size.pixelRatio
    const grow = (city: GlobeCity) => (city === motion.focus ? 1.35 : 1)
    markers.tunis.uniforms.uSize.value = marker * tick(since) * grow('tunis')
    markers.luxembourg.uniforms.uSize.value = marker * tick(since - JOURNEY.first) * grow('luxembourg')
    markers.fukuoka.uniforms.uSize.value = marker * tick(since - arrival) * grow('fukuoka')

    /* Slow ripple on the current city. */
    const ripple = (clock % 2.8) / 2.8
    pulse.scale.setScalar(1 + ripple * 1.7)
    pulseMaterial.uniforms.uOpacity.value = 0.5 * (1 - ripple)

    /* Pose: rest + slow sway + pointer + scroll + drag, eased. */
    if (!motion.dragging && clock - motion.dragReleasedAt > 1.2) motion.drag *= Math.exp(-delta / 0.32)
    const base = motion.focus ? facing(motion.focus) : rest
    const loose = motion.focus ? 0.35 : 1
    const targetYaw =
      base.yaw +
      radians(4) * loose * Math.sin((clock / 14) * Math.PI * 2) -
      radians(9) * loose * motion.pointerX -
      radians(18) * loose * motion.scroll -
      motion.drag
    const targetPitch = base.pitch + radians(5) * loose * motion.pointerY
    const ease = 1 - Math.exp(-delta / 0.35)
    const moving =
      Math.abs(targetYaw - motion.yaw) > 0.0015 || Math.abs(targetPitch - motion.pitch) > 0.0015 || motion.dragging
    motion.yaw += (targetYaw - motion.yaw) * ease
    motion.pitch += (targetPitch - motion.pitch) * ease
    pose(motion.yaw, motion.pitch)

    /* Idle frames run at about 30 fps; movement gets every frame. */
    if (!travelling && !moving && palette.mix >= 1 && time - lastRender < 30) return
    lastRender = time
    renderer.render(scene, camera)
    reportLabels()
  }

  const loop = (time: number) => {
    if (!running || disposed) return
    update(time)
    frameId = requestAnimationFrame(loop)
  }

  const onContextLost = (event: Event) => {
    event.preventDefault()
    running = false
    cancelAnimationFrame(frameId)
    options.onContextLost()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  return {
    resize(width, height) {
      frame(width, height, Math.min(window.devicePixelRatio || 1, 2))
      if (options.still || !running) drawStill()
    },
    setTheme(dark) {
      const next = PALETTES[dark ? 'dark' : 'light']
      if (next === palette.to) return
      palette.from = palette.to
      palette.to = next
      palette.mix = options.still || !running ? 1 : 0
      themeStart = clock
      applyPalette()
      if (options.still || !running) drawStill()
    },
    setPointer(x, y) {
      motion.pointerX = clamp(x, -1, 1)
      motion.pointerY = clamp(y, -1, 1)
    },
    setScroll(progress) {
      motion.scroll = clamp(progress, 0, 1)
    },
    dragBy(amount) {
      motion.dragging = true
      motion.drag = clamp(motion.drag + amount, -radians(38), radians(38))
    },
    dragEnd() {
      motion.dragging = false
      motion.dragReleasedAt = clock
    },
    focusCity(city) {
      motion.focus = city
      motion.drag = 0
      marked = city ?? 'fukuoka'
      placePulse()
      if (options.still || !running) drawStill()
    },
    setRunning(next) {
      if (options.still || disposed || next === running) return
      running = next
      cancelAnimationFrame(frameId)
      if (running) {
        lastTime = performance.now()
        frameId = requestAnimationFrame(loop)
      }
    },
    snapshot(width, height, dark) {
      const previous = { ...size }
      const previousPalette = { ...palette }
      const previousFocus = motion.focus
      motion.focus = null
      marked = 'fukuoka'
      placePulse()
      palette.from = palette.to = PALETTES[dark ? 'dark' : 'light']
      palette.mix = 1
      applyPalette()
      frame(width, height, 1)
      drawStill()
      const image = canvas.toDataURL('image/png')
      Object.assign(palette, previousPalette)
      applyPalette()
      frame(previous.width, previous.height, previous.pixelRatio)
      motion.focus = previousFocus
      marked = previousFocus ?? 'fukuoka'
      placePulse()
      drawStill()
      return image
    },
    dispose() {
      disposed = true
      running = false
      cancelAnimationFrame(frameId)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      disposables.forEach((item) => item.dispose())
      renderer.dispose()
    },
  }
}
