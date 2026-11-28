import config from './capabilities.json'
import type { StudyId } from './studies'

export type Capability = { id: StudyId; title: string; description: string; visual: string; lineworkVersion?: number }
export const groups = config.groups as { title: string; items: Capability[] }[]
export const capabilities = groups.flatMap(group => group.items)
export const serviceSceneId = (id: StudyId) => 'services-' + id
export const findCapability = (sceneId?: string) => capabilities.find(item => serviceSceneId(item.id) === sceneId)
