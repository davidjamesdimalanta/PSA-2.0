import { evaluateMorphEasing } from '../../../lib/morphEasing'

export const loopSeconds = 8
export const annotationFadeSeconds = .08
export const cardIds = ['program-spending', 'costs-commitments', 'supplier-balances', 'account-close', 'owned-assets', 'program-reporting'] as const
export type CardId = typeof cardIds[number]
export type CardObject = { id: string; master: string; instanceId: string; position: [number, number, number]; scale?: number; heading?: number; motion?: 'drive' | 'lift' | 'drill' }
export type CardStory = {
  id: CardId; name: string; question: string; copy: string; figmaNode: string
  objects: CardObject[]; annotations: { target: string; object: string; record: string }[]
}
// Verbatim question/supporting copy from 7260:5673. The record labels are a
// qualitative illustration of 6906:113399, never amounts or live ERP records.
export const cardStories: CardStory[] = [
  { id: 'program-spending', name: 'Program spending', figmaNode: '7260:5675',
    question: 'Where is each program’s money being spent?',
    copy: 'Allocate drilling, assays, surveys and field costs to the property or program they support. Review spending by project code and cost category.',
    objects: [{ id: 'rig', master: '5447:2031', instanceId: '5661:22501', position: [0, 0, 0], motion: 'drill' }, { id: 'generator', master: '5447:2071', instanceId: '5661:22966', position: [0, 0, 0] }, { id: 'support', master: '5447:2014', instanceId: '5661:22879', position: [0, 0, 0] }],
    annotations: [{ target: 'rig', object: 'Program EX-024', record: 'Drilling costs' }, { target: 'generator', object: 'Program EX-024', record: 'Power and water' }, { target: 'support', object: 'Program EX-024', record: 'Field support' }] },
  { id: 'costs-commitments', name: 'Costs and commitments', figmaNode: '7260:8939',
    question: 'What have we spent, and what is still committed?',
    copy: 'Set project budgets and code purchase orders to the relevant project. Review recorded costs alongside open purchase commitments.',
    objects: [{ id: 'warehouse', master: '5447:841', instanceId: '5661:25267', position: [0, 0, 0] }, { id: 'forklift', master: '5550:7488', instanceId: '5661:27224', position: [0, 0, 0], motion: 'lift' }],
    annotations: [{ target: 'warehouse', object: 'Program EX-024', record: '$126,000 after costs' }, { target: 'warehouse', object: 'Program EX-024', record: '−$8,000 committed' }, { target: 'forklift', object: 'Program EX-024', record: '$118,000 uncommitted' }] },
  { id: 'supplier-balances', name: 'Supplier balances', figmaNode: '7260:10745',
    question: 'Which suppliers do we owe?',
    copy: 'Keep supplier invoices and balances in Accounts Payable. Match invoices to purchase orders or code them to accounts or projects.',
    objects: [{ id: 'warehouse', master: '5447:841', instanceId: '5661:25267', position: [0, 0, 0] }, { id: 'workshop', master: '5447:859', instanceId: '5661:25940', position: [0, 0, 0] }, { id: 'forklift', master: '5550:7488', instanceId: '5661:27224', position: [0, 0, 0], motion: 'lift' }],
    annotations: [{ target: 'warehouse', object: 'Program EX-024', record: '$24,000 invoiced' }, { target: 'warehouse', object: 'Program EX-024', record: 'Match purchase orders' }, { target: 'workshop', object: 'Program EX-024', record: '$6,000 due' }] },
  { id: 'account-close', name: 'Account close', figmaNode: '7260:12428',
    question: 'Can finance trace and close the accounts?',
    copy: 'Maintain the financial record, process journals and close each period. Reconcile accounts and retain transaction histories for review.',
    objects: [{ id: 'office', master: '5447:789', instanceId: '5661:23605', position: [0, 0, 0] }, { id: 'field', master: '5447:2000', instanceId: '5661:24171', position: [0, 0, 0], motion: 'drive' }],
    annotations: [{ target: 'office', object: 'Program EX-024', record: '$24,000 posted' }, { target: 'office', object: 'Program EX-024', record: 'Reconcile bank accounts' }, { target: 'field', object: 'Program EX-024', record: '$0 difference' }] },
  { id: 'owned-assets', name: 'Owned assets', figmaNode: '7260:14185',
    question: 'How are owned assets accounted for?',
    copy: 'Maintain acquisition values and depreciation for equipment and other capital assets, with financial entries linked to the General Ledger.',
    objects: [{ id: 'rig', master: '5447:2031', instanceId: '5661:22501', position: [0, 0, 0], motion: 'drill' }, { id: 'second-rig', master: '5447:2031', instanceId: '5661:25097', position: [0, 0, 0], motion: 'drill' }],
    annotations: [{ target: 'rig', object: 'Program EX-024', record: '$180,000 acquired' }, { target: 'rig', object: 'Program EX-024', record: '−$36,000' }, { target: 'second-rig', object: 'Eastern drill site', record: '$144,000 asset value' }] },
  { id: 'program-reporting', name: 'Program reporting', figmaNode: '7260:15924',
    question: 'Can we explain the financial position of each program?',
    copy: 'Review costs, budgets and open orders by property, program or activity, alongside financial and supplier reports.',
    objects: [{ id: 'planning', master: '5447:789', instanceId: '5661:23605', position: [0, 0, 0] }, { id: 'logging', master: '5447:1255', instanceId: '5661:24792', position: [0, 0, 0] }, { id: 'field', master: '5447:2000', instanceId: '5661:24171', position: [0, 0, 0], motion: 'drive' }],
    annotations: [{ target: 'planning', object: 'Program EX-024', record: '$24,000 program costs' }, { target: 'planning', object: 'Program EX-024', record: '$8,000 open orders' }, { target: 'logging', object: 'Program EX-024', record: '$126,000 after costs' }] },
]
export const storyFor = (id: string) => cardStories.find(s => s.id === id) ?? cardStories[0]
export const loopPhase = (seconds: number) => ((seconds % loopSeconds) + loopSeconds) % loopSeconds / loopSeconds
export const loopExcursion = (phase: number) => (1 - Math.cos(phase * Math.PI * 2)) / 2
// A camera move is centered on a target change; callouts are hidden during it.
export const cameraMoveSeconds = .8
export function storyTiming(story: CardStory, phase: number, reduced = false, playbackRate = 1) {
  const segment = loopSeconds / 3, step = reduced ? 0 : Math.min(2, Math.floor(phase * 3))
  const elapsed = reduced ? segment / 2 : (phase * 3 - step) * segment
  const previous = story.annotations[(step + 2) % 3], current = story.annotations[step], next = story.annotations[(step + 1) % 3]
  const enters = previous.target !== current.target, leaves = next.target !== current.target
  const halfMove = cameraMoveSeconds * playbackRate / 2, fade = annotationFadeSeconds * playbackRate
  const entrance = enters ? evaluateMorphEasing('easeOut', (elapsed - halfMove) / fade) : 1
  const exit = leaves ? evaluateMorphEasing('easeOut', (segment - elapsed - halfMove) / fade) : 1
  const alpha = reduced ? 1 : Math.min(entrance, exit)
  const wipeSpan = .24 * playbackRate
  const wipeIn = enters ? 1 : evaluateMorphEasing('easeOut', elapsed / wipeSpan)
  const wipeOut = leaves ? 1 : evaluateMorphEasing('easeOut', (segment - elapsed) / wipeSpan)
  const wipe = reduced ? 1 : Math.min(wipeIn, wipeOut)
  let from = current.target, to = current.target, progress = 1
  if (!reduced && enters && elapsed < halfMove) {
    from = previous.target; to = current.target; progress = (elapsed + halfMove) / (2 * halfMove)
  } else if (!reduced && leaves && elapsed > segment - halfMove) {
    from = current.target; to = next.target; progress = (elapsed - segment + halfMove) / (2 * halfMove)
  }
  progress = Math.max(0, Math.min(1, progress)); progress = progress * progress * (3 - 2 * progress)
  return { ...current, step, alpha, wipe, camera: { from, to, progress } }
}
export const annotationAt = storyTiming
