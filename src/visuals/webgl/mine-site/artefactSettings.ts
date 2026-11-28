import catalog from './modelCatalog.json';
export const artefactApplicationDefaults = { heading: 0, activity: 1, showFills: true, showLines: true, showDots: false, lineColor: '#718591', dotColor: '#718591' };
export type ArtefactApplicationSettings = typeof artefactApplicationDefaults;
export type ArtefactOverride = Partial<ArtefactApplicationSettings>;
export type ArtefactOverrides = Record<string, ArtefactOverride>;
export const artefactApplicationKeys = Object.keys(artefactApplicationDefaults) as (keyof ArtefactApplicationSettings)[];
const masters = new Set(catalog.map(a => a.master));
export function parseArtefactOverrides(value: unknown): ArtefactOverrides {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw Error('Expected artefact definitions');
    const result: ArtefactOverrides = {};
    for (const [master, raw] of Object.entries(value)) {
        if (!masters.has(master) || !raw || typeof raw !== 'object' || Array.isArray(raw))
            throw Error('Invalid artefact ' + master);
        const settings: ArtefactOverride = {};
        for (const [key, v] of Object.entries(raw)) {
            if (!artefactApplicationKeys.includes(key as keyof ArtefactApplicationSettings))
                throw Error('Unknown artefact property ' + key);
            if (key === 'heading' || key === 'activity') {
                const min = key === 'heading' ? -180 : 0, max = key === 'heading' ? 180 : 2;
                if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
                    throw Error('Invalid artefact ' + key);
            }
            else if (key.endsWith('Color')) {
                if (typeof v !== 'string' || !/^#[\da-f]{6}$/i.test(v))
                    throw Error('Invalid artefact ' + key);
            }
            else if (typeof v !== 'boolean')
                throw Error('Invalid artefact ' + key);
            Object.assign(settings, { [key]: v });
        }
        if (Object.keys(settings).length)
            result[master] = settings;
    }
    return result;
}
export function instanceArtefactSettings(master: ArtefactOverride = {}, instance?: {
    heading: number;
    activity: number;
}) {
    const angle = (master.heading ?? 0) + (instance?.heading ?? 0);
    return { heading: ((angle + 180) % 360 + 360) % 360 - 180, activity: (master.activity ?? 1) * (instance?.activity ?? 1) };
}
