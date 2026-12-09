import { Component, useEffect, useState } from 'react'

const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev'

function details(error, extra = '') {
  return [
    `Build: ${BUILD}`,
    `URL: ${location.href}`,
    `Browser: ${navigator.userAgent}`,
    '',
    `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}`,
    (error?.stack ?? '').split('\n').slice(1, 8).join('\n'),
    extra,
  ].join('\n').trim()
}

function ErrorPanel({ text, onDismiss }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      /* clipboard blocked — text is selectable below */
    }
  }
  return (
    <div role="alert" className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-xl font-semibold text-rose-400">Something went wrong</h1>
      <p className="mt-1 text-sm text-neutral-400">กด Copy แล้วส่งข้อความนี้ให้ผู้พัฒนา</p>
      <pre className="mt-4 max-h-[50dvh] select-all overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-neutral-900 p-3 text-xs text-neutral-300">{text}</pre>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={copy} className="btn-primary">{copied ? 'Copied' : 'Copy details'}</button>
        <button onClick={() => { location.hash = '/collections'; location.reload() }} className="btn-secondary h-10">Reload app</button>
        {onDismiss && <button onClick={onDismiss} className="btn-secondary h-10">Dismiss</button>}
      </div>
    </div>
  )
}

// Catches errors thrown while rendering
export class ErrorBoundary extends Component {
  state = { error: null, info: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error(error, info)
    this.setState({ info })
  }
  render() {
    if (!this.state.error) return this.props.children
    const comp = (this.state.info?.componentStack ?? '').split('\n').filter(Boolean).slice(0, 6).join('\n')
    return <ErrorPanel text={details(this.state.error, comp && `\nComponents:${'\n'}${comp}`)} />
  }
}

// Catches errors outside rendering (click handlers, promises)
export function GlobalErrorOverlay() {
  const [error, setError] = useState(null)
  useEffect(() => {
    const onError = (e) => setError(e.error ?? new Error(e.message))
    const onRejection = (e) => setError(e.reason instanceof Error ? e.reason : new Error(String(e.reason)))
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])
  if (!error) return null
  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-neutral-950/95">
      <ErrorPanel text={details(error)} onDismiss={() => setError(null)} />
    </div>
  )
}

export { BUILD }
