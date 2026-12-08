import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { seedState } from './data/mock.js'

const KEY = 'tcg-portfolio:v1'
const StoreContext = createContext(null)

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* storage unavailable → fall back to seed */
  }
  return seedState()
}

function reducer(state, a) {
  switch (a.type) {
    case 'createCollection':
      return { ...state, collections: [...state.collections, { id: a.id, name: a.name, createdAt: a.at, cards: [] }] }
    case 'deleteCollection':
      return { ...state, collections: state.collections.filter((c) => c.id !== a.id) }
    case 'addCard': {
      const col = state.collections.find((c) => c.id === a.collectionId)
      if (!col) return state
      return {
        collections: state.collections.map((c) =>
          c.id === col.id ? { ...c, cards: [{ uid: a.uid, card: a.card, addedAt: a.at }, ...c.cards] } : c,
        ),
        history: [
          { id: a.historyId, type: 'add', card: a.card, collectionId: col.id, collectionName: col.name, at: a.at },
          ...state.history,
        ],
      }
    }
    case 'removeCard': {
      const col = state.collections.find((c) => c.id === a.collectionId)
      const entry = col?.cards.find((e) => e.uid === a.uid)
      if (!entry) return state
      return {
        collections: state.collections.map((c) =>
          c.id === col.id ? { ...c, cards: c.cards.filter((e) => e.uid !== a.uid) } : c,
        ),
        history: [
          { id: a.historyId, type: 'remove', card: entry.card, collectionId: col.id, collectionName: col.name, at: a.at },
          ...state.history,
        ],
      }
    }
    case 'reset':
      return seedState()
    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [toast, setToast] = useState(null)
  const timer = useRef()

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  }, [state])

  const notify = useCallback((message) => {
    clearTimeout(timer.current)
    setToast({ id: uid(), message })
    timer.current = setTimeout(() => setToast(null), 2200)
  }, [])

  const api = useMemo(
    () => ({
      createCollection(name) {
        const id = uid()
        dispatch({ type: 'createCollection', id, name: name.trim(), at: Date.now() })
        return id
      },
      deleteCollection: (id) => dispatch({ type: 'deleteCollection', id }),
      addCard: (collectionId, card) =>
        dispatch({ type: 'addCard', collectionId, card, uid: uid(), historyId: uid(), at: Date.now() }),
      removeCard: (collectionId, entryUid) =>
        dispatch({ type: 'removeCard', collectionId, uid: entryUid, historyId: uid(), at: Date.now() }),
      resetDemo: () => dispatch({ type: 'reset' }),
    }),
    [],
  )

  const value = useMemo(() => ({ state, ...api, toast, notify }), [state, api, toast, notify])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
