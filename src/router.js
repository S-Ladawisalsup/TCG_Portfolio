import { useEffect, useState } from 'react'

// Hash routing works on GitHub Pages without 404 tricks:
// #/collections, #/collections/<id>, #/search, #/history, #/settings
export const TABS = ['collections', 'search', 'history', 'settings']

function parse() {
  const [tab, id] = window.location.hash.replace(/^#\/?/, '').split('/')
  if (!TABS.includes(tab)) return { tab: 'collections' }
  return { tab, id: tab === 'collections' && id ? decodeURIComponent(id) : undefined }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => setRoute(parse())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export const navigate = (path) => {
  window.location.hash = `/${path}`
}
