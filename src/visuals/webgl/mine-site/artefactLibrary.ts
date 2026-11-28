import catalog from './modelCatalog.json';
import { artefactApplicationDefaults, artefactApplicationKeys, parseArtefactOverrides, type ArtefactOverride, type ArtefactOverrides } from './artefactSettings';
export const artefactLibraryKey = 'psa-studio:artefacts:v1';
const changedEvent = 'psa-artefacts-changed';
const empty: ArtefactOverrides = Object.freeze({});
let cachedRaw: string | null | undefined, cached: ArtefactOverrides = empty, memoryOnly = false;
/** Migrate authored values, not defaults auto-saved by merely opening a model. */
function migrateLegacy() {
    const result: ArtefactOverrides = {};
    for (const { master } of catalog) {
        try {
            const raw = JSON.parse(localStorage.getItem('psa-wave-studio:scene:v1:model:' + master) ?? 'null');
            if (!raw || typeof raw !== 'object')
                continue;
            const edits = Object.fromEntries(artefactApplicationKeys.filter(key => raw[key] !== undefined && raw[key] !== artefactApplicationDefaults[key]).map(key => [key, raw[key]]));
            Object.assign(result, parseArtefactOverrides({ [master]: edits }));
        }
        catch { /* One damaged legacy preview must not discard other definitions. */ }
    }
    return result;
}
export function readArtefactLibrary(): ArtefactOverrides {
    if (typeof window === 'undefined')
        return empty;
    if (memoryOnly)
        return cached;
    try {
        let raw = localStorage.getItem(artefactLibraryKey);
        if (raw === null) {
            cached = migrateLegacy();
            raw = JSON.stringify(cached);
            try {
                localStorage.setItem(artefactLibraryKey, raw);
            }
            catch {
                memoryOnly = true;
            }
        }
        if (raw !== cachedRaw) {
            try {
                cached = parseArtefactOverrides(JSON.parse(raw));
            }
            catch {
                cached = empty;
            }
            cachedRaw = raw;
        }
    }
    catch {
        memoryOnly = true;
    }
    return cached;
}
export function replaceArtefactLibrary(value: ArtefactOverrides) {
    const next = parseArtefactOverrides(value), raw = JSON.stringify(next);
    cached = next;
    cachedRaw = raw;
    let error = '';
    try {
        localStorage.setItem(artefactLibraryKey, raw);
        memoryOnly = false;
    }
    catch {
        memoryOnly = true;
        error = 'Browser storage is unavailable. Export JSON to keep your changes.';
    }
    window.dispatchEvent(new Event(changedEvent));
    return error;
}
export function updateArtefact(master: string, patch: ArtefactOverride | null) {
    const next = { ...readArtefactLibrary() };
    if (patch === null)
        delete next[master];
    else
        next[master] = { ...next[master], ...patch };
    return replaceArtefactLibrary(next);
}
export function subscribeArtefactLibrary(listener: () => void) {
    const storage = (event: StorageEvent) => { if (event.key === artefactLibraryKey || event.key === null) {
        memoryOnly = false;
        listener();
    } };
    window.addEventListener(changedEvent, listener);
    window.addEventListener('storage', storage);
    return () => { window.removeEventListener(changedEvent, listener); window.removeEventListener('storage', storage); };
}
