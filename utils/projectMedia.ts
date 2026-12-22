import type { ProjectImage } from '~/types/cv'

/* How a project's screenshots are composed on its card:
 * - duo: a wide capture with a phone or an extension panel floating over it
 * - trio: three phones side by side (no wide capture available)
 * - solo: one wide capture, with the remaining ones as tiles underneath */
export type StageLayout = 'duo' | 'trio' | 'solo'

export const isTallImage = (image: ProjectImage) => image.frame === 'phone' || image.frame === 'panel'

export interface StageComposition {
  layout: StageLayout
  /** Images shown large in the stage, in display order. */
  lead: ProjectImage[]
}

export const composeStage = (images: ProjectImage[]): StageComposition => {
  const wide = images.find((image) => !isTallImage(image))
  const tall = images.filter(isTallImage)

  if (!wide) {
    const phones = images.filter((image) => image.frame === 'phone')
    return phones.length >= 3
      ? { layout: 'trio', lead: phones.slice(0, 3) }
      : { layout: 'solo', lead: images.slice(0, 1) }
  }

  return tall.length ? { layout: 'duo', lead: [wide, tall[0]] } : { layout: 'solo', lead: [wide] }
}
