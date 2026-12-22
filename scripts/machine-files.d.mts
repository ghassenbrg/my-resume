import type { CVConfig, CVData } from '../types/cv'

export function monthYear(iso: string): string
export function isoMonth(text?: string): string | undefined
export function isoPeriod(period?: string): [string | undefined, string | undefined]
export function renderLlmsTxt(data: CVData, config: CVConfig): string
export function renderLlmsFullTxt(data: CVData, config: CVConfig): string
export function renderJsonResume(data: CVData, config: CVConfig): Record<string, unknown>
export function renderMachineFiles(data: CVData, config: CVConfig): Record<'llms.txt' | 'llms-full.txt' | 'resume.json', string>
