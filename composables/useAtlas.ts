import { getAtlasCopy } from '~/data/atlas'

/* Night Atlas interface strings in the active language. */
export const useAtlas = () => {
  const { activeLanguage } = useCvData()
  return computed(() => getAtlasCopy(activeLanguage.value))
}
