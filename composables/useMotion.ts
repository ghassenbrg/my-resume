/* Shared helpers for motion that script drives (pointer-following, springs,
 * element.animate). The stylesheet's reduced-motion rule cannot reach these,
 * so every such effect asks here first. */

/* True when the visitor asked their device for less motion. Safe on the server (false). */
export const prefersReducedMotion = (): boolean =>
  Boolean(import.meta.client) && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* The same, kept up to date for templates and watchers. */
export const useReducedMotion = () => {
  const reduced = useState<boolean>('reduced-motion', () => false)
  onMounted(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => { reduced.value = query.matches }
    read()
    query.addEventListener('change', read)
    onBeforeUnmount(() => query.removeEventListener('change', read))
  })
  return reduced
}

/* True for a mouse or trackpad, false for a finger. Hover effects ask this. */
export const hasFinePointer = (): boolean =>
  Boolean(import.meta.client) && window.matchMedia('(hover: hover) and (pointer: fine)').matches

export interface Spring {
  /** Ease towards a value. */
  set: (to: number) => void
  /** Go to a value at once, without motion. */
  jump: (to: number) => void
  stop: () => void
}

/* A small spring: `set` eases the value towards its target and calls `onUpdate`
 * on each frame until it rests, then stops asking for frames. Write the value
 * to a unitless custom property and let the stylesheet turn it into a transform. */
export const createSpring = (
  onUpdate: (value: number) => void,
  { stiffness = 170, damping = 22, start = 0 }: { stiffness?: number; damping?: number; start?: number } = {},
): Spring => {
  let value = start
  let velocity = 0
  let target = start
  let frame = 0
  let last = 0
  const step = (now: number) => {
    const dt = Math.min(0.032, (now - last) / 1000)
    last = now
    velocity += (stiffness * (target - value) - damping * velocity) * dt
    value += velocity * dt
    if (Math.abs(target - value) < 0.0005 && Math.abs(velocity) < 0.0005) {
      value = target
      velocity = 0
      frame = 0
      onUpdate(value)
      return
    }
    onUpdate(value)
    frame = requestAnimationFrame(step)
  }
  return {
    set(to: number) {
      target = to
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
    },
    jump(to: number) {
      cancelAnimationFrame(frame)
      frame = 0
      value = target = to
      velocity = 0
      onUpdate(value)
    },
    stop() {
      cancelAnimationFrame(frame)
      frame = 0
    },
  }
}
