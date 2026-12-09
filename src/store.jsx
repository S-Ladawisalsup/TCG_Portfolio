import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as ops from './data/schema.js'
import { idbGet, idbSet } from './data/db.js'
import { checkAccess, readFile, writeFile, SyncConflict } from './sync/github.js'

// Local-first store:
//  - the working copy lives in IndexedDB (fast, offline)
//  - when a GitHub repo is connected, changes are pushed ~1.5s after the last edit,
//    and the remote file is pulled + merged on start, on focus and when back online.

const CONFIG_KEY = 'tcg-portfolio:sync-config' // { owner, repo, path, branch, token } — this device only
const META_KEY = 'tcg-portfolio:sync-meta' // { lastSyncedAt }
const SYNC_DELAY = 1500
const PULL_THROTTLE = 15_000

const StoreContext = createContext(null)

const lsGet = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}
const lsSet = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k)
    else localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* storage unavailable */
  }
}
const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
const now = () => new Date().toISOString()

export function StoreProvider({ children }) {
  const [data, setData] = useState(null) // null while loading from IndexedDB
  const dataRef = useRef(null)
  const editCount = useRef(0)

  const [config, setConfig] = useState(() => lsGet(CONFIG_KEY))
  const configRef = useRef(config)
  const [sync, setSync] = useState(() => ({
    status: lsGet(CONFIG_KEY) ? 'idle' : 'off', // off | idle | syncing | error | offline
    lastSyncedAt: lsGet(META_KEY)?.lastSyncedAt ?? null,
    error: null,
  }))

  const [toast, setToast] = useState(null)
  const toastTimer = useRef()
  const syncTimer = useRef()
  const inFlight = useRef(null)
  const rerun = useRef(false)
  const lastPull = useRef(0)
  const runSyncRef = useRef()

  const notify = useCallback((message) => {
    clearTimeout(toastTimer.current)
    setToast({ id: uid(), message })
    toastTimer.current = setTimeout(() => setToast(null), 2200)
  }, [])

  const commit = useCallback((next) => {
    dataRef.current = next
    setData(next)
    idbSet('data', next).catch(() => {})
  }, [])

  const scheduleSync = useCallback(() => {
    clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => runSyncRef.current(), SYNC_DELAY)
  }, [])

  const runSync = useCallback(async () => {
    const cfg = configRef.current
    if (!cfg || !dataRef.current) return
    if (inFlight.current) {
      rerun.current = true
      return inFlight.current
    }
    clearTimeout(syncTimer.current)
    lastPull.current = Date.now()

    const task = (async () => {
      setSync((s) => ({ ...s, status: 'syncing', error: null }))
      try {
        let done = false
        for (let attempt = 0; attempt < 3 && !done; attempt++) {
          const startEdits = editCount.current
          const remote = await readFile(cfg)
          const remoteData = remote ? ops.migrate(remote.data) : null
          if (remote && !remoteData) throw new Error(`${cfg.path} in the repo is not a TCG Portfolio data file`)
          const merged = remoteData ? ops.mergeData(dataRef.current, remoteData) : dataRef.current

          if (!remoteData || ops.fingerprint(merged) !== ops.fingerprint(remoteData)) {
            try {
              await writeFile(cfg, merged, remote?.sha)
            } catch (e) {
              if (e instanceof SyncConflict) continue // someone else wrote first → pull again and re-merge
              throw e
            }
          }
          // Fold in anything edited locally while we were on the network
          const latest = ops.mergeData(dataRef.current, merged)
          if (ops.fingerprint(latest) !== ops.fingerprint(dataRef.current)) commit(latest)
          if (editCount.current !== startEdits) rerun.current = true
          done = true
        }
        if (!done) throw new Error('Could not sync: the file kept changing. Try again.')
        const at = now()
        lsSet(META_KEY, { lastSyncedAt: at })
        setSync({ status: 'idle', lastSyncedAt: at, error: null })
      } catch (e) {
        const offline = !navigator.onLine || e instanceof TypeError
        setSync((s) => ({
          ...s,
          status: offline ? 'offline' : 'error',
          error: offline ? 'Offline — changes are saved on this device and will sync later' : e.message,
        }))
      } finally {
        inFlight.current = null
        if (rerun.current) {
          rerun.current = false
          scheduleSync()
        }
      }
    })()
    inFlight.current = task
    return task
  }, [commit, scheduleSync])
  runSyncRef.current = runSync

  const apply = useCallback((fn) => {
    const cur = dataRef.current
    if (!cur) return
    const next = fn(cur)
    if (next === cur) return
    editCount.current++
    commit(next)
    if (configRef.current) scheduleSync()
  }, [commit, scheduleSync])

  // Load from IndexedDB on start
  useEffect(() => {
    let alive = true
    ;(async () => {
      let d = null
      try {
        d = ops.migrate(await idbGet('data'))
      } catch {
        /* IndexedDB unavailable → start empty */
      }
      if (!alive) return
      d ??= ops.emptyData()
      dataRef.current = d
      setData(d)
      lsSet('tcg-portfolio:v1', null) // old mock-data key
      navigator.storage?.persist?.().catch(() => {})
      if (configRef.current) runSyncRef.current()
    })()
    return () => {
      alive = false
    }
  }, [])

  // Pull when the app comes back to the foreground / back online; push pending edits when hidden
  useEffect(() => {
    const onVisible = () => {
      if (!configRef.current || !dataRef.current) return
      if (document.visibilityState === 'hidden') {
        if (syncTimer.current) runSyncRef.current()
      } else if (Date.now() - lastPull.current > PULL_THROTTLE) {
        runSyncRef.current()
      }
    }
    const onOnline = () => configRef.current && runSyncRef.current()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  const api = useMemo(() => ({
    createCollection(name) {
      const id = uid()
      apply((d) => ops.createCollection(d, { id, name: name.trim(), at: now() }))
      return id
    },
    deleteCollection: (id) => apply((d) => ops.deleteCollection(d, { id, at: now() })),
    changeQty: (collectionId, card, delta) =>
      apply((d) => ops.changeQty(d, { collectionId, card, delta, at: now(), itemId: uid(), historyId: uid() })),

    exportData: () => dataRef.current,
    importData(raw) {
      const incoming = ops.migrate(raw)
      if (!incoming) throw new Error('This is not a TCG Portfolio backup file')
      apply((d) => ops.mergeData(d, incoming))
    },
    loadDemo: () => apply((d) => ops.mergeData(d, ops.demoData())),
    clearLocal() {
      editCount.current++
      commit(ops.emptyData())
      lsSet(META_KEY, null)
      if (configRef.current) runSyncRef.current() // pulls the repo copy back down
    },

    async connect(cfg) {
      const clean = {
        owner: cfg.owner.trim(),
        repo: cfg.repo.trim(),
        path: cfg.path.trim().replace(/^\/+/, '') || 'data.json',
        branch: cfg.branch.trim(),
        token: cfg.token.trim(),
      }
      const info = await checkAccess(clean)
      if (!info.private) throw new Error('This repository is public. Use a private repository so your data stays private.')
      if (!info.canPush) throw new Error('This token cannot write to the repository (needs Contents: Read and write).')
      configRef.current = clean
      setConfig(clean)
      lsSet(CONFIG_KEY, clean)
      setSync((s) => ({ ...s, status: 'idle', error: null }))
      await runSyncRef.current()
    },
    disconnect() {
      clearTimeout(syncTimer.current)
      configRef.current = null
      setConfig(null)
      lsSet(CONFIG_KEY, null)
      lsSet(META_KEY, null)
      setSync({ status: 'off', lastSyncedAt: null, error: null })
    },
    syncNow: () => runSyncRef.current(),
  }), [apply, commit])

  const value = useMemo(
    () => ({ data, sync, config, toast, notify, ...api }),
    [data, sync, config, toast, notify, api],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
