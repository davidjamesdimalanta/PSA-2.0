import { cardIds, type CardId } from '../exploration-cards/stories'
import type { ConfigIssue } from './validateWaveConfig'
export type QuestionCardsConfig = { kind: 'exploration-cards'; card: CardId; speed: number; annotations: boolean }
export function validateQuestionCardsConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a card preset.' }]
  const v = value as Record<string, unknown>, issues: ConfigIssue[] = []
  if (v.kind !== 'exploration-cards') issues.push({ field: 'kind', message: 'Expected exploration-cards.' })
  if (!cardIds.includes(v.card as CardId)) issues.push({ field: 'card', message: 'Unknown exploration card.' })
  if (typeof v.speed !== 'number' || !Number.isFinite(v.speed) || v.speed < .25 || v.speed > 2) issues.push({ field: 'speed', message: 'Expected speed from .25 to 2.' })
  if (typeof v.annotations !== 'boolean') issues.push({ field: 'annotations', message: 'Expected a boolean.' })
  for (const key of Object.keys(v)) if (!['kind', 'card', 'speed', 'annotations'].includes(key)) issues.push({ field: key, message: 'Unknown field.' })
  return issues
}
export function parseQuestionCardsConfig(value: unknown): QuestionCardsConfig {
  const issues = validateQuestionCardsConfig(value)
  if (issues.length) throw Error(issues.map(i => `${i.field}: ${i.message}`).join('\n'))
  return value as QuestionCardsConfig
}
