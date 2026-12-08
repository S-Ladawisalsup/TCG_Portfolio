import { useState } from 'react'

export default function NewCollectionForm({ onCreate, autoFocus = false, label = 'Create' }) {
  const [name, setName] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    onCreate(name.trim())
    setName('')
  }
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={autoFocus} maxLength={40}
        placeholder="Collection name" className="input min-w-0 flex-1" />
      <button type="submit" disabled={!name.trim()} className="btn-primary">{label}</button>
    </form>
  )
}
