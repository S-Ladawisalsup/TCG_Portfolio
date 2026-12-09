import { useEffect } from 'react'
import Sidebar, { Logo } from './components/Sidebar.jsx'
import BottomNav from './components/BottomNav.jsx'
import Toast from './components/Toast.jsx'
import Collections from './pages/Collections.jsx'
import CollectionDetail from './pages/CollectionDetail.jsx'
import Search from './pages/Search.jsx'
import History from './pages/History.jsx'
import Settings from './pages/Settings.jsx'
import { useRoute } from './router.js'
import { useStore } from './store.jsx'

export default function App() {
  const route = useRoute()
  const { data } = useStore()
  // Braces matter: newer browsers return a Promise from scrollTo(), and React would
  // treat that returned value as a cleanup function and crash on the next navigation.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.tab, route.id])

  if (!data) {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <div className="animate-pulse"><Logo /></div>
      </div>
    )
  }

  let page
  if (route.tab === 'search') page = <Search />
  else if (route.tab === 'history') page = <History />
  else if (route.tab === 'settings') page = <Settings />
  else if (route.id) page = <CollectionDetail key={route.id} id={route.id} />
  else page = <Collections />

  return (
    <div className="min-h-dvh">
      <Sidebar route={route} />
      <div className="md:pl-20 lg:pl-64">
        {/* pb-28 keeps content clear of the mobile bottom nav */}
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 md:px-8 md:pb-12">{page}</main>
      </div>
      <BottomNav route={route} />
      <Toast />
    </div>
  )
}
