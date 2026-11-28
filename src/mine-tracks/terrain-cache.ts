const databaseName = 'psa-mine-terrain-cache'
const experimentFlag = `${databaseName}-experiment`
const blockedFlag = `${experimentFlag}:blocked`
const storeName = 'snapshot'
const slot = 'exploration'

export type TerrainMesh = {
  group: 'ground' | 'roads' | 'nature'
  kind: 'faces' | 'lines' | 'dots'
  position: Float32Array
  color?: Float32Array
}
export type TerrainSnapshot = TerrainMesh[]
const layout: [TerrainMesh['group'], TerrainMesh['kind']][] = [
  ['ground', 'faces'], ['ground', 'lines'], ['ground', 'dots'],
  ['roads', 'faces'], ['roads', 'lines'], ['roads', 'faces'],
  ['nature', 'lines'], ['nature', 'dots'],
]

export function validTerrainSnapshot(value: unknown): value is TerrainSnapshot {
  if (!Array.isArray(value) || value.length !== layout.length) return false
  let bytes = 0
  for (const [index, [group, kind]] of layout.entries()) {
    const mesh = value[index] as TerrainMesh | undefined
    if (mesh?.group !== group || mesh.kind !== kind || !(mesh.position instanceof Float32Array)) return false
    if (!mesh.position.length || mesh.position.length % (kind === 'faces' ? 9 : kind === 'lines' ? 6 : 3)) return false
    bytes += mesh.position.byteLength
    if (kind === 'faces') {
      if (!(mesh.color instanceof Float32Array) || mesh.color.length !== mesh.position.length / 3) return false
      bytes += mesh.color.byteLength
    } else if (mesh.color !== undefined) return false
  }
  return bytes < 10_000_000
}

function openDatabase(view: Window, canCreate: () => boolean, readOnly = false) {
  return new Promise<IDBDatabase | null | 'missing'>(resolve => {
    let request: IDBOpenDBRequest
    let unavailable = false
    try { request = view.indexedDB.open(databaseName, 1) } catch { resolve(null); return }
    request.onupgradeneeded = () => {
      if (unavailable || !canCreate()) {
        request.transaction?.abort()
        if (readOnly) resolve('missing')
      } else request.result.createObjectStore(storeName)
    }
    request.onerror = () => resolve(null)
    request.onblocked = () => { unavailable = true; resolve(null) }
    request.onsuccess = () => {
      if (unavailable) request.result.close()
      else resolve(request.result)
    }
  })
}

export function beginTerrainCache(view: Window, key: string) {
  let storage: Storage | undefined
  let marked = false
  try {
    if (view.sessionStorage.getItem(experimentFlag) !== '0' && view.sessionStorage.getItem(blockedFlag) !== '1') {
      storage = view.localStorage
      marked = storage.getItem(databaseName) === key
    }
  } catch { storage = undefined }
  const started = view.performance.now()
  let state = storage ? marked ? 'pending' : 'unmarked' : 'disabled'
  let readMs = 0
  let snapshot: TerrainSnapshot | undefined
  let canceled = false
  let readTransaction: IDBTransaction | undefined
  let writeTransaction: IDBTransaction | undefined
  let cancelQueued: (() => void) | undefined

  function finishRead(next: string) {
    if (canceled || state !== 'pending') return
    state = next
    readMs = Math.round(view.performance.now() - started)
    if (next === 'miss' || next === 'unavailable') {
      try {
        if (storage?.getItem(databaseName) === key) storage.removeItem(databaseName)
      } catch { /* An inaccessible marker cannot affect rendering. */ }
    }
  }

  if (marked) void openDatabase(view, () => false, true).then(database => {
    if (database === 'missing') { finishRead('miss'); return }
    if (!database) { finishRead('unavailable'); return }
    if (canceled || state !== 'pending') { database.close(); return }
    try {
      const transaction = readTransaction = database.transaction(storeName, 'readonly')
      const request = transaction.objectStore(storeName).get(slot)
      request.onsuccess = () => {
        if (canceled || state !== 'pending') return
        const entry = request.result
        if (entry?.key === key && validTerrainSnapshot(entry.meshes)) {
          snapshot = entry.meshes
          finishRead('hit')
        } else finishRead('miss')
      }
      transaction.oncomplete = () => { readTransaction = undefined; database.close() }
      transaction.onabort = () => { readTransaction = undefined; finishRead('unavailable'); database.close() }
    } catch { finishRead('unavailable'); database.close() }
  })

  function queue(callback: () => void) {
    if (typeof view.requestIdleCallback === 'function') {
      const id = view.requestIdleCallback(callback)
      cancelQueued = () => view.cancelIdleCallback(id)
    } else {
      const id = view.setTimeout(callback, 750)
      cancelQueued = () => view.clearTimeout(id)
    }
  }

  return {
    take: marked ? () => {
      const result = snapshot
      snapshot = undefined
      return result
    } : undefined,
    finishLookup() {
      if (state === 'pending') {
        finishRead('late')
        try { readTransaction?.abort() } catch { /* Read already completed. */ }
      }
      snapshot = undefined
      return { state, readMs }
    },
    scheduleWrite(createSnapshot: () => TerrainSnapshot | undefined, canWrite: () => boolean, report: (state: string) => void) {
      if (!storage || state === 'hit' || state === 'late' || state === 'unavailable' || canceled) return
      const frame = view.requestAnimationFrame(() => queue(() => {
        cancelQueued = undefined
        if (canceled || view.document.hidden) return
        if (!canWrite()) { report('busy'); return }
        void openDatabase(view, () => !canceled).then(database => {
          if (!database || database === 'missing') { if (!canceled) report('unavailable'); return }
          if (canceled || view.document.hidden) { database.close(); return }
          queue(() => {
            cancelQueued = undefined
            if (canceled || view.document.hidden) { database.close(); return }
            if (!canWrite()) { database.close(); report('busy'); return }
            try {
              const meshes = createSnapshot()
              if (!validTerrainSnapshot(meshes)) { database.close(); report('invalid'); return }
              const transaction = writeTransaction = database.transaction(storeName, 'readwrite')
              transaction.objectStore(storeName).put({ key, meshes }, slot)
              transaction.oncomplete = () => {
                writeTransaction = undefined
                database.close()
                if (canceled) return
                try { storage!.setItem(databaseName, key); report('saved') }
                catch {
                  try { view.sessionStorage.setItem(blockedFlag, '1') } catch { /* Optional session guard. */ }
                  report('marker-unavailable')
                }
              }
              transaction.onabort = () => { writeTransaction = undefined; database.close(); if (!canceled) report('unavailable') }
            } catch { database.close(); if (!canceled) report('unavailable') }
          })
          const cancel = cancelQueued
          cancelQueued = () => { cancel?.(); database.close() }
        })
      }))
      cancelQueued = () => view.cancelAnimationFrame(frame)
    },
    cancel() {
      canceled = true
      snapshot = undefined
      cancelQueued?.()
      cancelQueued = undefined
      try { readTransaction?.abort() } catch { /* Read already completed. */ }
      try { writeTransaction?.abort() } catch { /* Write already completed. */ }
    },
  }
}
