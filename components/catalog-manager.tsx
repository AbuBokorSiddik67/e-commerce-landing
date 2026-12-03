'use client'

import { useEffect, useState } from 'react'
import { Check, Eye, EyeOff, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'

type Taxonomy = {
  id: string
  kind: 'Category' | 'Collection'
  name: string
  is_visible: boolean
}

export function CatalogManager({ kind }: { kind: Taxonomy['kind'] }) {
  const [items, setItems] = useState<Taxonomy[]>([])
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  async function refresh() {
    const response = await fetch('/api/admin/taxonomies')
    const result = await response.json()
    if (response.ok) {
      setItems(
        result.taxonomies.filter((item: Taxonomy) => item.kind === kind),
      )
    } else setError(result.error || 'Could not load groups.')
    setLoading(false)
  }

  useEffect(() => {
    void refresh()
  }, [kind])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    const response = await fetch('/api/admin/taxonomies', {
      method: editing ? 'PATCH' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(editing ? { id: editing, name } : { kind, name }),
    })
    const result = await response.json()
    if (!response.ok) {
      setError(result.error || 'Could not save this group.')
      return
    }
    setName('')
    setEditing(null)
    await refresh()
  }

  async function toggleVisibility(item: Taxonomy) {
    setUpdating(item.id)
    setError('')
    try {
      const response = await fetch('/api/admin/taxonomies', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: item.id, isVisible: !item.is_visible }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Could not update visibility.')
        return
      }
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, is_visible: result.taxonomy.is_visible }
            : entry,
        ),
      )
    } finally {
      setUpdating(null)
    }
  }

  async function remove(item: Taxonomy) {
    if (
      !window.confirm(
        `Remove “${item.name}” from your ${kind.toLowerCase()} list?`,
      )
    ) {
      return
    }
    const response = await fetch('/api/admin/taxonomies', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: item.id }),
    })
    const result = await response.json()
    if (!response.ok) {
      setError(result.error || 'Could not remove this group.')
      return
    }
    await refresh()
  }

  return (
    <section className="dashboard-card collection-admin">
      <div className="management-tools">
        <div>
          <p className="card-kicker">{kind.toUpperCase()} MANAGEMENT</p>
          <span className="subtle-card-text">
            {kind === 'Collection'
              ? 'Each visible collection gets its own section on the homepage.'
              : `Create and organize your store ${kind.toLowerCase()}s.`}
          </span>
        </div>
      </div>
      <form className="taxonomy-form" onSubmit={save}>
        <label className="sr-only" htmlFor={`taxonomy-${kind}`}>
          {editing ? 'Rename' : 'New'} {kind.toLowerCase()}
        </label>
        <input
          id={`taxonomy-${kind}`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          required
          placeholder={`${editing ? 'Rename' : 'Add a'} ${kind.toLowerCase()}…`}
        />
        <button className="button-dark" type="submit">
          {editing ? <Check /> : <Plus />}
          {editing ? 'Save' : `Add ${kind.toLowerCase()}`}
        </button>
        {editing && (
          <button
            type="button"
            className="cancel-button"
            onClick={() => {
              setEditing(null)
              setName('')
            }}
          >
            <X />
            Cancel
          </button>
        )}
      </form>
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      <div className="taxonomy-list">
        {loading ? (
          <p className="subtle-card-text">Loading…</p>
        ) : items.length ? (
          items.map((item) => (
            <div
              className={`taxonomy-row ${item.is_visible ? '' : 'is-hidden'}`}
              key={item.id}
            >
              <span>
                <Tag />
                {item.name}
                {kind === 'Collection' && !item.is_visible && (
                  <small className="taxonomy-state">Hidden</small>
                )}
              </span>
              <div>
                {kind === 'Collection' && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.is_visible}
                    aria-label={`${item.name} on the homepage`}
                    title={item.is_visible ? 'Visible on homepage' : 'Hidden from homepage'}
                    disabled={updating === item.id}
                    onClick={() => void toggleVisibility(item)}
                  >
                    {item.is_visible ? <Eye /> : <EyeOff />}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Rename ${item.name}`}
                  onClick={() => {
                    setEditing(item.id)
                    setName(item.name)
                  }}
                >
                  <Pencil />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => void remove(item)}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="empty-table">
            No {kind.toLowerCase()}s yet. Add one above.
          </p>
        )}
      </div>
    </section>
  )
}
