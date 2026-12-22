/* Interface strings for the "Selected work" set pieces (the live screenshot
 * stages). Résumé content stays in public/cv-data-*.json. */
export type WorkFxLanguage = 'en' | 'fr' | 'jp' | 'ar'

export interface WorkFxCopy {
  /** Label of the button that stops the screenshots from changing by themselves. */
  pause: string
  /** Label of the same button once stopped. */
  play: string
  /** "{i}" and "{n}" are replaced with the position and the total. */
  position: string
  /** Label of a thumbnail. "{i}" and "{n}" as above, "{caption}" is the capture's own caption. */
  show: string
  /** Viewer: enlarge a wide capture to the full height of the screen, and back. */
  zoomIn: string
  zoomOut: string
}

export const workFxCopy: Record<WorkFxLanguage, WorkFxCopy> = {
  en: {
    pause: 'Pause screenshots',
    play: 'Play screenshots',
    position: '{i} / {n}',
    show: 'Show screenshot {i} of {n}: {caption}',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
  },
  fr: {
    pause: 'Mettre les captures en pause',
    play: 'Faire défiler les captures',
    position: '{i} / {n}',
    show: 'Afficher la capture {i} sur {n} : {caption}',
    zoomIn: 'Agrandir',
    zoomOut: 'Réduire',
  },
  jp: {
    pause: 'スクリーンショットの切り替えを止める',
    play: 'スクリーンショットを自動で切り替える',
    position: '{i} / {n}',
    show: 'スクリーンショット {i} / {n} を表示：{caption}',
    zoomIn: '拡大する',
    zoomOut: '元の大きさに戻す',
  },
  ar: {
    pause: 'إيقاف تبديل لقطات الشاشة',
    play: 'تشغيل تبديل لقطات الشاشة',
    position: '{i} / {n}',
    show: 'عرض لقطة الشاشة {i} من {n}: {caption}',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
  },
}

export const getWorkFxCopy = (language: string | null | undefined): WorkFxCopy =>
  workFxCopy[(language ?? 'en') as WorkFxLanguage] ?? workFxCopy.en
