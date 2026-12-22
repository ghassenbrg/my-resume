import type { Project } from '~/types/cv'

/* One shared full-screen viewer for project screenshots. Cards call open();
 * the viewer component in the layout renders whatever is selected. */
export const useScreenshotViewer = () => {
  const project = useState<Project | null>('viewer-project', () => null)
  const index = useState<number>('viewer-index', () => 0)

  const open = (target: Project, at = 0) => {
    if (!target.images?.length) {
      return
    }
    project.value = target
    index.value = Math.min(Math.max(at, 0), target.images.length - 1)
  }

  const close = () => {
    project.value = null
  }

  const step = (delta: number) => {
    const total = project.value?.images?.length ?? 0
    if (total) {
      index.value = (index.value + delta + total) % total
    }
  }

  return { project, index, open, close, step }
}
