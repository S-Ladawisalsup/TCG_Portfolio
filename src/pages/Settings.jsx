import { useRef, useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import { SyncDot, syncLabel } from '../components/SyncStatus.jsx'
import { plural } from '../components/format.js'
import { listCollections, totalQty } from '../data/schema.js'
import { useStore } from '../store.jsx'
import { BUILD } from '../components/ErrorBoundary.jsx'

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" back="#/collections" subtitle="Sync ข้อมูลข้ามอุปกรณ์ และ backup" />
      <div className="max-w-2xl space-y-8">
        <SyncSection />
        <BackupSection />
        <DataSection />
        <p className="text-center text-xs text-neutral-600" data-testid="build">Build {BUILD}</p>
      </div>
    </>
  )
}

function Section({ title, description, children }) {
  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-500">{title}</h2>
      {description && <p className="mt-1 text-sm text-neutral-400">{description}</p>}
      <div className="mt-3 rounded-2xl border border-white/10 bg-neutral-900/50 p-4">{children}</div>
    </section>
  )
}

// ---------------- Sync ----------------
function SyncSection() {
  const { config, sync, syncNow, disconnect } = useStore()
  return (
    <Section title="Sync with GitHub"
      description="เก็บข้อมูลเป็นไฟล์ JSON ใน private repo ของคุณ เปิดแอปที่เครื่องไหนก็เห็นข้อมูลเดียวกัน">
      {config ? (
        <div>
          <div className="flex items-start gap-3">
            <SyncDot status={sync.status} className="mt-1.5" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{config.owner}/{config.repo}</p>
              <p className="truncate font-mono text-xs text-neutral-500">
                {config.path}{config.branch ? ` @ ${config.branch}` : ''}
              </p>
              <p className="mt-1 text-sm text-neutral-300" data-testid="sync-status">{syncLabel(sync)}</p>
              {sync.error && <p className="mt-1 text-sm text-rose-400" role="alert">{sync.error}</p>}
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={syncNow} disabled={sync.status === 'syncing'} className="btn-secondary disabled:opacity-50">
              <Icon name="refresh" className={`size-4 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} strokeWidth={2} />
              Sync now
            </button>
            <button onClick={disconnect} className="btn-secondary">Disconnect</button>
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Disconnect ลบ token ออกจากเครื่องนี้เท่านั้น ข้อมูลในเครื่องและใน repo ยังอยู่
          </p>
        </div>
      ) : (
        <ConnectForm />
      )}
    </Section>
  )
}

function ConnectForm() {
  const { connect, sync } = useStore()
  const [form, setForm] = useState({ owner: '', repo: '', path: 'data.json', branch: '', token: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const ready = form.owner.trim() && form.repo.trim() && form.token.trim()

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await connect(form)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <details className="rounded-xl bg-white/5 px-4 py-3 text-sm text-neutral-300">
        <summary className="cursor-pointer font-medium text-neutral-100">วิธีเตรียม repo และ token (ทำครั้งเดียว)</summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-neutral-400">
          <li>สร้าง repo ใหม่บน GitHub แบบ <b className="text-neutral-200">Private</b> เช่น <code>tcg-data</code></li>
          <li>
            ไปที่ GitHub → Settings → Developer settings → <b className="text-neutral-200">Fine-grained tokens</b> → Generate new token
          </li>
          <li>Repository access: <b className="text-neutral-200">Only select repositories</b> → เลือก repo ข้อมูลอันเดียว</li>
          <li>Permissions → Repository → <b className="text-neutral-200">Contents: Read and write</b> (อย่างอื่นไม่ต้อง)</li>
          <li>คัดลอก token มาวางด้านล่าง แล้วทำแบบเดียวกันบนทุกเครื่องที่ใช้</li>
        </ol>
      </details>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Owner" value={form.owner} onChange={set('owner')} placeholder="username" />
        <Field label="Repository" value={form.repo} onChange={set('repo')} placeholder="tcg-data" />
        <Field label="File path" value={form.path} onChange={set('path')} placeholder="data.json" mono />
        <Field label="Branch" value={form.branch} onChange={set('branch')} placeholder="default" hint="optional" />
      </div>
      <Field label="Token" type="password" value={form.token} onChange={set('token')} placeholder="Paste token here" mono />

      {(error || sync.error) && <p className="text-sm text-rose-400" role="alert">{error || sync.error}</p>}

      <button type="submit" disabled={!ready || busy} className="btn-primary h-11 w-full">
        {busy ? 'Connecting…' : 'Connect'}
      </button>
      <p className="text-xs text-neutral-500">
        Token เก็บไว้ในเครื่องนี้เท่านั้น ไม่ถูกส่งไปที่อื่นนอกจาก api.github.com · ถ้ามีไฟล์ใน repo อยู่แล้ว
        ข้อมูลในเครื่องจะถูก merge รวมกับไฟล์นั้น
      </p>
    </form>
  )
}

function Field({ label, hint, mono, ...props }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 flex justify-between text-xs font-medium text-neutral-400">
        {label} {hint && <span className="font-normal text-neutral-600">{hint}</span>}
      </span>
      <input {...props} autoCapitalize="off" autoCorrect="off" spellCheck={false}
        className={`input w-full ${mono ? 'font-mono' : ''}`} />
    </label>
  )
}

// ---------------- Backup ----------------
function BackupSection() {
  const { exportData, importData, notify } = useStore()
  const fileRef = useRef()
  const [error, setError] = useState(null)

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tcg-portfolio-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const doImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    try {
      importData(JSON.parse(await file.text()))
      notify('Imported and merged')
    } catch (err) {
      setError(err instanceof SyntaxError ? 'File is not valid JSON' : err.message)
    }
  }

  return (
    <Section title="Backup" description="ดาวน์โหลดข้อมูลทั้งหมดเป็นไฟล์ JSON หรือนำเข้าจากไฟล์ (จะ merge กับข้อมูลที่มี ไม่เขียนทับ)">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={doExport} className="btn-secondary">
          <Icon name="download" className="size-4" strokeWidth={2} /> Export JSON
        </button>
        <button onClick={() => fileRef.current.click()} className="btn-secondary">
          <Icon name="upload" className="size-4" strokeWidth={2} /> Import JSON
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={doImport} className="hidden"
          data-testid="import-file" />
      </div>
      {error && <p className="mt-3 text-sm text-rose-400" role="alert">{error}</p>}
    </Section>
  )
}

// ---------------- Data on this device ----------------
function DataSection() {
  const { data, config, loadDemo, clearLocal, notify } = useStore()
  const [confirm, setConfirm] = useState(false)
  const collections = listCollections(data)
  const cards = totalQty(Object.values(data.items).filter((i) => !i.deleted))

  return (
    <Section title="Data on this device">
      <p className="text-sm text-neutral-300">
        {plural(collections.length, 'collection')} · {plural(cards, 'card')} · {data.history.length} history {data.history.length === 1 ? 'entry' : 'entries'}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => { loadDemo(); notify('Demo data loaded') }} disabled={!!config}
          className="btn-secondary disabled:opacity-40" title={config ? 'Disconnect sync first' : undefined}>
          Load demo data
        </button>
        <button onClick={() => setConfirm(true)} className="btn-danger">Clear this device</button>
      </div>
      {config && <p className="mt-2 text-xs text-neutral-500">Demo data ปิดไว้ขณะเชื่อม sync เพื่อไม่ให้ข้อมูลตัวอย่างปนเข้า repo</p>}

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Clear data on this device?">
        <p className="text-sm text-neutral-400">
          {config
            ? 'ลบข้อมูลในเครื่องนี้ แล้วดึงข้อมูลจาก repo ลงมาใหม่ ข้อมูลใน repo ไม่ถูกลบ'
            : 'ข้อมูลทั้งหมดในเครื่องนี้จะหายถาวร (ยังไม่ได้เชื่อม sync) — แนะนำให้ Export JSON ก่อน'}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button onClick={() => setConfirm(false)} className="btn-secondary">Cancel</button>
          <button onClick={() => { clearLocal(); setConfirm(false); notify('Cleared') }} className="btn-danger">Clear</button>
        </div>
      </Sheet>
    </Section>
  )
}
