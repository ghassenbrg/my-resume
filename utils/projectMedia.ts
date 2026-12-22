import type { ProjectImage } from '~/types/cv'

/* How a project's screenshots are composed on its card:
 * - duo: a wide capture with a phone or an extension panel floating over it
 * - trio: three phones side by side (no wide capture available)
 * - solo: one frame that shows every capture in turn
 * Each composition is made of slots. A slot shows one capture at a time and
 * cross-fades through the captures assigned to it. */
export type StageLayout = 'duo' | 'trio' | 'solo'
export type StageSlotRole = 'main' | 'float' | 'phone' | 'solo'

export const isTallImage = (image: ProjectImage) => image.frame === 'phone' || image.frame === 'panel'

export interface StageSlot {
  role: StageSlotRole
  /** Indexes into the project's images, in the order this slot shows them. */
  images: number[]
}

export interface StageComposition {
  layout: StageLayout
  /** Images shown on first render, in display order. */
  lead: ProjectImage[]
  slots: StageSlot[]
  /** Index of the image in focus on first render. */
  start: number
}

export const composeStage = (images: ProjectImage[]): StageComposition => {
  const all = images.map((_: ProjectImage, index: number) => index)
  const wide = images.findIndex((image: ProjectImage) => !isTallImage(image))
  const tall = all.filter((index: number) => isTallImage(images[index]))

  if (wide < 0) {
    const phones = images.filter((image: ProjectImage) => image.frame === 'phone')
    if (phones.length >= 3) {
      const slots: StageSlot[] = [0, 1, 2].map((slot: number) => ({
        role: 'phone',
        images: all.filter((index: number) => index % 3 === slot),
      }))
      // The middle phone leads, as it does in a still composition.
      return { layout: 'trio', lead: images.slice(0, 3), slots, start: 1 }
    }
    return { layout: 'solo', lead: images.slice(0, 1), slots: images.length ? [{ role: 'solo', images: all }] : [], start: 0 }
  }

  if (tall.length) {
    return {
      layout: 'duo',
      lead: [images[wide], images[tall[0]]],
      slots: [
        { role: 'main', images: all.filter((index: number) => !isTallImage(images[index])) },
        { role: 'float', images: tall },
      ],
      start: wide,
    }
  }

  return { layout: 'solo', lead: [images[wide]], slots: [{ role: 'solo', images: all }], start: wide }
}

/** Which slot of a composition shows the image at `index`. */
export const slotOfImage = (composition: StageComposition, index: number): number =>
  Math.max(0, composition.slots.findIndex((slot: StageSlot) => slot.images.includes(index)))

/** The image each slot shows before anything is selected. */
export const initialSlotImages = (composition: StageComposition): number[] =>
  composition.slots.map((slot: StageSlot) => slot.images[0] ?? 0)

/* Frame geometry. The browser bar and the phone bezel are sized as a share of
 * the frame's width (see .frame__bar and .frame--phone in fx-work.css), so a
 * frame's outer proportions follow from the capture alone. */
const BROWSER_BAR = 0.044
const PHONE_BEZEL = 0.032

/** Width divided by height of a capture inside its frame. */
export const frameRatio = (image: ProjectImage): number => {
  const tallness = image.height / image.width
  if (image.frame === 'browser') return 1 / (tallness + BROWSER_BAR)
  if (image.frame === 'phone') return 1 / ((1 - 2 * PHONE_BEZEL) * tallness + 2 * PHONE_BEZEL)
  return 1 / tallness
}

/* The stage is a fixed 16:10 box on every screen, so cards keep one height
 * whatever they show. Slots are sized as a share of the box's width. */
export const STAGE_BOX = 1.6
const DUO_OVERLAP = 0.07
const TRIO_GAP = 0.035

/** Width of each slot as a share of the stage's width (0 to 1). */
export const slotWidths = (composition: StageComposition, images: ProjectImage[]): number[] => {
  const ratios = composition.slots.map((slot: StageSlot) => frameRatio(images[slot.images[0]]))
  if (composition.layout === 'duo') {
    // The wide capture takes most of the height; the tall one overlaps its corner.
    const main = (0.88 * ratios[0]) / STAGE_BOX
    const float = (0.74 * ratios[1]) / STAGE_BOX
    const scale = Math.min(1, (1 + DUO_OVERLAP) / (main + float))
    return [main * scale, float * scale]
  }
  if (composition.layout === 'trio') {
    const widths = ratios.map((ratio: number) => (0.9 * ratio) / STAGE_BOX)
    const sum = widths.reduce((total: number, width: number) => total + width, 0)
    const scale = Math.min(1, (1 - 2 * TRIO_GAP) / sum)
    return widths.map((width: number) => width * scale)
  }
  return ratios.map((ratio: number) => Math.min(1, ratio / STAGE_BOX))
}

export interface FrameFit {
  /** Share of the slot's width the frame takes (0 to 1). */
  width: number
  /** The frame fills the slot and the capture is cut at the bottom. */
  crop: boolean
}

/* A slot keeps the proportions of its first capture so the card never changes
 * height. A later capture that is a little taller (a longer page in the same
 * window) is cut at the bottom; any other shape is fitted inside and centred. */
export const fitFrame = (image: ProjectImage, slotRatio: number): FrameFit => {
  const ratio = frameRatio(image)
  if (ratio >= slotRatio * 0.995) return { width: 1, crop: false }
  const windowed = image.frame === 'browser' || image.frame === 'window'
  if (windowed && ratio >= slotRatio * 0.7) return { width: 1, crop: true }
  return { width: ratio / slotRatio, crop: false }
}

/* ---------- Live stages ----------
 * Screenshot stages take turns: only one on the page changes by itself at a
 * time. A stage may run while most of it is in view (or it fills most of the
 * screen); among those, the one nearest the middle of the screen runs. Stages
 * that sit side by side pass the turn on after each full round. Everything
 * stops while the tab is hidden or the full-screen viewer is open. Browser
 * only: call from onMounted. */
export interface LiveStageHooks {
  /** False once the visitor has stopped this stage. */
  eligible: () => boolean
  /** Called when this stage starts or stops being the running one. */
  onLive: (live: boolean) => void
}

export interface LiveStageHandle {
  /** The stage has shown all of its captures once. */
  lapDone: () => void
  /** Eligibility changed: choose again. */
  refresh: () => void
  unregister: () => void
}

interface LiveStageEntry extends LiveStageHooks {
  element: HTMLElement
  inView: boolean
}

const SAME_ROW = 90

let entries: LiveStageEntry[] = []
let observer: IntersectionObserver | null = null
let running: LiveStageEntry | null = null
let frame = 0
const blockers = new Set<string>()

const setRunning = (next: LiveStageEntry | null) => {
  if (next === running) return
  running?.onLive(false)
  running = next
  next?.onLive(true)
}

const centreOffset = (entry: LiveStageEntry) => {
  const box = entry.element.getBoundingClientRect()
  return Math.abs(box.top + box.height / 2 - window.innerHeight / 2)
}

/** Stages that may run now, nearest the middle first, limited to one row. */
const currentRow = (): LiveStageEntry[] => {
  const candidates = entries.filter((entry: LiveStageEntry) => entry.inView && entry.eligible())
  if (candidates.length < 2) return candidates
  const offsets = new Map<LiveStageEntry, number>(candidates.map((entry: LiveStageEntry) => [entry, centreOffset(entry)]))
  const nearest = Math.min(...offsets.values())
  return candidates.filter((entry: LiveStageEntry) => (offsets.get(entry) ?? Infinity) <= nearest + SAME_ROW)
}

const choose = (passTurn = false) => {
  frame = 0
  if (blockers.size || document.hidden) {
    setRunning(null)
    return
  }
  const row = currentRow()
  if (!row.length) {
    setRunning(null)
    return
  }
  const at = running ? row.indexOf(running) : -1
  if (at < 0) setRunning(row[0])
  else if (passTurn) setRunning(row[(at + 1) % row.length])
}

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(() => choose())
}

const onScroll = () => {
  // One stage in view needs no measuring: the observer already decided.
  if (entries.filter((entry: LiveStageEntry) => entry.inView).length > 1) schedule()
}

const start = () => {
  observer = new IntersectionObserver(
    (changes: IntersectionObserverEntry[]) => {
      for (const change of changes) {
        const entry = entries.find((candidate: LiveStageEntry) => candidate.element === change.target)
        if (!entry) continue
        const rootHeight = change.rootBounds?.height ?? window.innerHeight
        entry.inView =
          change.isIntersecting && (change.intersectionRatio >= 0.6 || change.intersectionRect.height >= rootHeight * 0.6)
      }
      schedule()
    },
    { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
  )
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
  document.addEventListener('visibilitychange', schedule)
}

const stop = () => {
  observer?.disconnect()
  observer = null
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', schedule)
  document.removeEventListener('visibilitychange', schedule)
  cancelAnimationFrame(frame)
  frame = 0
  running = null
}

const idleHandle: LiveStageHandle = { lapDone: () => {}, refresh: () => {}, unregister: () => {} }

export const registerLiveStage = (element: unknown, hooks: LiveStageHooks): LiveStageHandle => {
  // Nothing to watch (no element, or a browser without the observer): the stage simply stays still.
  if (typeof window === 'undefined' || !('IntersectionObserver' in window) || !(element instanceof HTMLElement)) {
    return idleHandle
  }
  const entry: LiveStageEntry = { ...hooks, element, inView: false }
  if (!observer) start()
  entries.push(entry)
  // Document order, so that a row of stages takes turns from its start.
  entries.sort((a: LiveStageEntry, b: LiveStageEntry) =>
    a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  )
  observer?.observe(element)

  return {
    lapDone: () => {
      if (running === entry) choose(true)
    },
    refresh: schedule,
    unregister: () => {
      observer?.unobserve(element)
      entries = entries.filter((candidate: LiveStageEntry) => candidate !== entry)
      if (running === entry) running = null
      if (entries.length) schedule()
      else stop()
    },
  }
}

/** Stops every stage while `reason` holds (for example the open viewer). */
export const blockLiveStages = (reason: string, blocked: boolean) => {
  if (blocked) blockers.add(reason)
  else blockers.delete(reason)
  if (observer) schedule()
}

/** Resolves once the image at `src` can be shown without a blank frame. */
export const whenImageReady = (src: string, patience = 1500): Promise<void> =>
  new Promise((resolve: () => void) => {
    const image = new Image()
    const timer = window.setTimeout(resolve, patience)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    image.src = src
    if (typeof image.decode === 'function') image.decode().then(done, done)
    else {
      image.onload = done
      image.onerror = done
    }
  })
