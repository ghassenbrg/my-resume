import type { Project } from '~/types/cv'

/* One shared full-screen viewer for project screenshots. Cards call open();
 * the viewer component in the layout renders whatever is selected. */
export const useScreenshotViewer = () => {
  const project = useState<Project | null>('viewer-project', () => null)
  const index = useState<number>('viewer-index', () => 0)
  /* False while the picture that was tapped is still flying to its place in
   * the viewer. A tile may rearrange its pictures behind the viewer only
   * once this is true: the flight reads where the picture started. */
  const settled = useState<boolean>('viewer-settled', () => false)

  const open = (target: Project, at = 0) => {
    if (!target.images?.length) {
      return
    }
    settled.value = false
    project.value = target
    index.value = Math.min(Math.max(at, 0), target.images.length - 1)
  }

  const close = () => {
    project.value = null
    settled.value = false
  }

  const step = (delta: number) => {
    const total = project.value?.images?.length ?? 0
    if (total) {
      index.value = (index.value + delta + total) % total
    }
  }

  return { project, index, settled, open, close, step }
}
