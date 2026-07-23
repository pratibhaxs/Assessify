import { useEffect, useState } from 'react'
import { subjectApi } from '../../api/subjectApi'
import { adminApi }   from '../../api/adminApi'
import toast from 'react-hot-toast'

const empty = { name: '', description: '', subjectId: '', orderIndex: 0 }

export default function ManageTopics() {
  const [subjects, setSubjects] = useState([])
  const [topics,   setTopics]   = useState([])
  const [selSub,   setSelSub]   = useState('')
  const [form,     setForm]     = useState(empty)
  const [editing,  setEditing]  = useState(null)
  const [saving,   setSaving]   = useState(false)

  useEffect(() => {
    subjectApi.getAll().then(res => {
      const subs = res.data.data || []
      setSubjects(subs)
      if (subs.length > 0) {
        setSelSub(subs[0].id)
        setForm(p => ({ ...p, subjectId: subs[0].id }))
      }
    })
  }, [])

  useEffect(() => { if (selSub) loadTopics(selSub) }, [selSub])

  async function loadTopics(subId) {
    try {
      const res = await subjectApi.getTopics(subId)
      setTopics(res.data.data || [])
    } catch { setTopics([]) }
  }

  function startEdit(t) {
    setEditing(t.id)
    setForm({ name: t.name, description: t.description || '', subjectId: selSub, orderIndex: t.orderIndex || 0 })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() { setEditing(null); setForm({ ...empty, subjectId: selSub }) }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await adminApi.updateTopic(editing, form)
        toast.success('Topic updated')
      } else {
        await adminApi.createTopic(form)
        toast.success('Topic created')
      }
      cancelEdit()
      loadTopics(selSub)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this topic?')) return
    try {
      await adminApi.deleteTopic(id)
      toast.success('Topic deleted')
      loadTopics(selSub)
    } catch { toast.error('Delete failed') }
  }

  return (
    <div>
      <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Manage topics</h2>

      <div className="mb-4">
        <label className="block text-xs text-gray-500 mb-1">Filter by subject</label>
        <select value={selSub}
          onChange={e => { setSelSub(e.target.value); setForm(p => ({ ...p, subjectId: e.target.value })) }}
          className="input-field w-full sm:w-52">
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <form onSubmit={handleSave} className="card p-4 sm:p-5 mb-5 space-y-3">
        <h3 className="text-sm font-medium text-gray-700">
          {editing ? 'Edit topic' : 'Add new topic'}
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Topic name *</label>
            <input value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="input-field" placeholder="e.g. Normalization" required />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Order index</label>
            <input type="number" value={form.orderIndex}
              onChange={e => setForm(p => ({ ...p, orderIndex: Number(e.target.value) }))}
              className="input-field" min={0} />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Description</label>
          <input value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            className="input-field" placeholder="Brief description…" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="submit" disabled={saving} className="btn-primary text-sm">
            {saving ? 'Saving…' : editing ? 'Update' : 'Add topic'}
          </button>
          {editing && (
            <button type="button" onClick={cancelEdit} className="btn-secondary text-sm">Cancel</button>
          )}
        </div>
      </form>

      {topics.length === 0 ? (
        <p className="text-sm text-gray-400">No topics for this subject yet.</p>
      ) : (
        <div className="card divide-y divide-gray-100">
          {topics.map(t => (
            <div key={t.id} className="flex items-center justify-between px-4 sm:px-5 py-3 gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{t.name}</p>
                {t.description && <p className="text-xs text-gray-400 truncate">{t.description}</p>}
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button onClick={() => startEdit(t)}
                  className="text-xs text-primary-600 hover:underline font-medium">Edit</button>
                <button onClick={() => handleDelete(t.id)}
                  className="text-xs text-red-500 hover:underline font-medium">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
