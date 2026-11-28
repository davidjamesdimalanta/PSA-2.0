import { useSyncExternalStore } from 'react';
import { readArtefactLibrary, subscribeArtefactLibrary } from './artefactLibrary';
export function useArtefactLibrary() { return useSyncExternalStore(subscribeArtefactLibrary, readArtefactLibrary, readArtefactLibrary); }
