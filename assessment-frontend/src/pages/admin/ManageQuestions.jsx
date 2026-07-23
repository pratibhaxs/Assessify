import { useEffect, useState } from 'react'
import { subjectApi } from '../../api/subjectApi'
import { adminApi }   from '../../api/adminApi'
import toast from 'react-hot-toast'

const DIFFICULTIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
const QUESTION_TYPES = ['MCQ', 'DESCRIPTIVE', 'CODING']

const emptyForm = {
  body: '',
  questionType: 'MCQ',
  difficulty: 'INTERMEDIATE',
  subjectId: '',
  topicId: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOption: 'A',
  explanation: '',
  codeTemplate: '',
  expectedOutput: '',
}

export default function ManageQuestions() {
  const [subjects,  setSubjects]  = useState([])
  const [topics,    setTopics]    = useState([])
  const [questions, setQuestions] = useState([])
  const [form,      setForm]      = useState(emptyForm)
  const [editing,   setEditing]   = useState(null)
  const [saving,    setSaving]    = useState(false)
  const [selSub,    setSelSub]    = useState('')

  useEffect(() => {
    subjectApi.getAll().then(res => {
      const subs = res.data.data || []
      setSubjects(subs)
      if (subs.length > 0) {
        setSelSub(subs[0].id)
        setForm(p => ({ ...p, subjectId: subs[0].id }))
        loadTopics(subs[0].id)
      }
    })
  }, [])

  async function loadTopics(subId) {
    try {
      const res = await subjectApi.getTopics(subId)
      const t = res.data.data || []
      setTopics(t)
      setForm(p => ({ ...p, topicId: t.length > 0 ? t[0].id : '' }))
    } catch { setTopics([]) }
  }

  async function loadQuestions(topicId) {
    if (!topicId) return
    try {
      const res = await adminApi.getQuestions(topicId)
      setQuestions(res.data.data || [])
    } catch { setQuestions([]) }
  }

  function handleSubjectChange(subId) {
    setSelSub(subId)
    setForm(p => ({ ...p, subjectId: subId, topicId: '' }))
    setQuestions([])
    loadTopics(subId)
  }

  function handleTopicChange(topicId) {
    setForm(p => ({ ...p, topicId }))
    loadQuestions(topicId)
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
  }

  function startEdit(q) {
    setEditing(q.id)
    setForm({
      body:           q.body || '',
      questionType:   q.questionType || 'MCQ',
      difficulty:     q.difficulty || 'INTERMEDIATE',
      subjectId:      selSub,
      topicId:        form.topicId,
      optionA:        q.optionA || '',
      optionB:        q.optionB || '',
      optionC:        q.optionC || '',
      optionD:        q.optionD || '',
      correctOption:  q.correctOption || 'A',
      explanation:    q.explanation || '',
      codeTemplate:   q.codeTemplate || '',
      expectedOutput: q.expectedOutput || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditing(null)
    setForm(p => ({ ...emptyForm, subjectId: selSub, topicId: p.topicId }))
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.topicId) { toast.error('Select a topic first'); return }
    if (!form.body.trim()) { toast.error('Question body is required'); return }
    setSaving(true)
    try {
      const payload = {
        body:           form.body,
        questionType:   form.questionType,
        difficulty:     form.difficulty,
        topicId:        form.topicId,
        optionA:        form.questionType === 'MCQ' ? form.optionA : null,
        optionB:        form.questionType === 'MCQ' ? form.optionB : null,
        optionC:        form.questionType === 'MCQ' ? form.optionC : null,
        optionD:        form.questionType === 'MCQ' ? form.optionD : null,
        correctOption:  form.questionType === 'MCQ' ? form.correctOption : form.correctOption,
        explanation:    form.explanation,
        codeTemplate:   form.questionType === 'CODING' ? form.codeTemplate : null,
        expectedOutput: form.questionType === 'CODING' ? form.expectedOutput : null,
      }
      if (editing) {
        await adminApi.updateQuestion(editing, payload)
        toast.success('Question updated')
      } else {
        await adminApi.createQuestion(payload)
        toast.success('Question added')
      }
      cancelEdit()
      loadQuestions(form.topicId)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this question?')) return
    try {
      await adminApi.deleteQuestion(id)
      toast.success('Deleted')
      loadQuestions(form.topicId)
    } catch { toast.error('Delete failed') }
  }

  const isMcq     = form.questionType === 'MCQ'
  const isCoding  = form.questionType === 'CODING'

  return (
    <div>
      <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Manage questions</h2>

      {/* Subject + Topic filters */}
      <div className="grid sm:grid-cols-2 gap-3 mb-5">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Subject</label>
          <select value={selSub} onChange={e => handleSubjectChange(e.target.value)}
            className="input-field w-full">
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Topic</label>
          <select value={form.topicId} onChange={e => handleTopicChange(e.target.value)}
            className="input-field w-full">
            <option value="">Select topic</option>
            {topics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="card p-4 sm:p-5 mb-5 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">
          {editing ? 'Edit question' : 'Add new question'}
        </h3>

        {/* Question type + Difficulty */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Question type *</label>
            <select name="questionType" value={form.questionType} onChange={handleChange}
              className="input-field w-full">
              {QUESTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Difficulty *</label>
            <select name="difficulty" value={form.difficulty} onChange={handleChange}
              className="input-field w-full">
              {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>

        {/* Question body */}
        <div>
          <label className="block text-xs text-gray-500 mb-1">Question *</label>
          <textarea name="body" value={form.body} onChange={handleChange}
            className="input-field resize-none h-20" required
            placeholder="Enter the question here…" />
        </div>

        {/* MCQ options */}
        {isMcq && (
          <div className="space-y-3">
            <p className="text-xs font-medium text-gray-500">Options</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {['A','B','C','D'].map(opt => (
                <div key={opt}>
                  <label className="block text-xs text-gray-500 mb-1">Option {opt}</label>
                  <input name={`option${opt}`} value={form[`option${opt}`]} onChange={handleChange}
                    className="input-field" placeholder={`Option ${opt}`} />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Correct option *</label>
              <select name="correctOption" value={form.correctOption} onChange={handleChange}
                className="input-field w-32">
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>
          </div>
        )}

        {/* DESCRIPTIVE — model answer */}
        {!isMcq && !isCoding && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">Model answer</label>
            <textarea name="correctOption" value={form.correctOption} onChange={handleChange}
              className="input-field resize-y h-24"
              placeholder="Write the model/expected answer here…" />
          </div>
        )}

        {/* CODING fields */}
        {isCoding && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Code template <span className="text-gray-400">(starter code shown to user)</span>
              </label>
              <textarea name="codeTemplate" value={form.codeTemplate} onChange={handleChange}
                className="input-field resize-y h-24 font-mono text-sm"
                placeholder="n = int(input())" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Expected output</label>
              <input name="expectedOutput" value={form.expectedOutput} onChange={handleChange}
                className="input-field font-mono" placeholder="120" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Model answer / solution</label>
              <textarea name="correctOption" value={form.correctOption} onChange={handleChange}
                className="input-field resize-y h-24 font-mono text-sm"
                placeholder="Write the complete solution here…" />
            </div>
          </div>
        )}

        {/* Explanation */}
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            Explanation <span className="text-gray-400">(optional)</span>
          </label>
          <textarea name="explanation" value={form.explanation} onChange={handleChange}
            className="input-field resize-none h-16"
            placeholder="Explain the correct answer…" />
        </div>

        <div className="flex gap-2 flex-wrap">
          <button type="submit" disabled={saving} className="btn-primary text-sm">
            {saving ? 'Saving…' : editing ? 'Update question' : 'Add question'}
          </button>
          {editing && (
            <button type="button" onClick={cancelEdit} className="btn-secondary text-sm">
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Questions list */}
      {questions.length === 0 ? (
        <p className="text-sm text-gray-400">
          {form.topicId ? 'No questions for this topic yet.' : 'Select a topic to see questions.'}
        </p>
      ) : (
        <div className="card divide-y divide-gray-100">
          {questions.map((q, idx) => (
            <div key={q.id} className="px-4 sm:px-5 py-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`badge text-xs ${
                    q.questionType === 'CODING'      ? 'bg-orange-100 text-orange-700'
                    : q.questionType === 'DESCRIPTIVE' ? 'bg-blue-100 text-blue-700'
                    :                                   'bg-gray-100 text-gray-600'
                  }`}>{q.questionType}</span>
                  <span className={`badge text-xs ${
                    q.difficulty === 'BEGINNER'     ? 'bg-green-100 text-green-700'
                    : q.difficulty === 'ADVANCED'   ? 'bg-red-100 text-red-700'
                    :                                 'bg-yellow-100 text-yellow-700'
                  }`}>{q.difficulty}</span>
                </div>
                <p className="text-sm text-gray-800 truncate">
                  {idx + 1}. {q.body}
                </p>
                {q.questionType === 'MCQ' && q.correctOption && (
                  <p className="text-xs text-green-600 mt-0.5">
                    Correct: {q.correctOption}
                  </p>
                )}
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button onClick={() => startEdit(q)}
                  className="text-xs text-primary-600 hover:underline font-medium">Edit</button>
                <button onClick={() => handleDelete(q.id)}
                  className="text-xs text-red-500 hover:underline font-medium">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}