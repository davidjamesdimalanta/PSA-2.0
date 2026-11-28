import approved from './developmentLayout.json'
import { siteToWorld } from './siteLayout'
import type { V3 } from './linework'

export type DevelopmentOccurrence = {
  id: string
  master: string
  key: string
  name: string
  variant: string
  x: number
  y: number
  w: number
  h: number
  groundAnchor: number[]
  runtimeMaster?: string
  legacyId?: string
}

export const developmentOccurrences: readonly DevelopmentOccurrence[] = approved.objects
const byKey = new Map(developmentOccurrences.map(item => [item.key, item]))

export function developmentOccurrence(key: string): DevelopmentOccurrence {
  const occurrence = byKey.get(key)
  if (!occurrence) throw Error('Missing approved Development occurrence: ' + key)
  return occurrence
}

export const developmentNature = developmentOccurrences.filter(({key}) => /^(rock|tree)-/.test(key))

export function occurrenceGroundPoint(item: DevelopmentOccurrence, anchor = item.groundAnchor): V3 {
  return siteToWorld(item.x + anchor[0], item.y + anchor[1])
}
