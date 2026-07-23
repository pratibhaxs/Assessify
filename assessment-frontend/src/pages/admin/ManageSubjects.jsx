import { useEffect, useState } from 'react'
import { subjectApi } from '../../api/subjectApi'
import { adminApi }   from '../../api/adminApi'
import toast from 'react-hot-toast'

const empty = { name: '', code: '', description: '' }

export default function ManageSubjects() {
  const [subjects, setSubjects] = useState([])
  const [form,     setForm]     = useState(empty)
  const [editing,  setEditing]  = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [saving,   setSaving]   = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const res = await subjectApi.getAll()
      setSubjects(res.data.data || [])
    } finally { setLoading(false) }
  }

  function startEdit(sub) {
    setEditing(sub.id)
    setForm({ name: sub.name, code: sub.code || '', description: sub.description || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() { setEditing(null); setForm(empty) }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await adminApi.updateSubject(editing, form)
        toast.success('Subject updated')
      } else {
        await adminApi.createSubject(form)
        toast.success('Subject created')
      }
      cancelEdit()
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this subject? All topics and questions will be removed.')) return
    try {
      await adminApi.deleteSubject(id)
      toast.success('Subject deleted')
      load()
    } catch { toast.error('Delete failed') }
  }

  return (
    <div>
      <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
        Manage subjects
      </h2>

      {/* Form */}
      <form onSubmit={handleSave} className="card p-4 sm:p-5 mb-5 space-y-3">
        <h3 className="text-sm font-medium text-gray-700">
          {editing ? 'Edit subject' : 'Add new subject'}
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Name *</label>
            <input value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="input-field" placeholder="e.g. Database Management"
              required />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Code</label>
            <input value={form.code}
              onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
              className="input-field" placeholder="e.g. DBMS" />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Description</label>
          <textarea value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            className="input-field resize-none h-16"
            placeholder="Brief description…" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="submit" disabled={saving} className="btn-primary text-sm">
            {saving ? 'Saving…' : editing ? 'Update' : 'Add subject'}
          </button>
          {editing && (
            <button type="button" onClick={cancelEdit} className="btn-secondary text-sm">
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* List */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : subjects.length === 0 ? (
        <p className="text-sm text-gray-400">No subjects yet.</p>
      ) : (
        <div className="card divide-y divide-gray-100">
          {subjects.map(sub => (
            <div key={sub.id} className="flex items-center justify-between px-4 sm:px-5 py-3 gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{sub.name}</p>
                {sub.code && <p className="text-xs text-gray-400">{sub.code}</p>}
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button onClick={() => startEdit(sub)}
                  className="text-xs text-primary-600 hover:underline font-medium">
                  Edit
                </button>
                <button onClick={() => handleDelete(sub.id)}
                  className="text-xs text-red-500 hover:underline font-medium">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
