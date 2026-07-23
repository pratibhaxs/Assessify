import { useEffect, useState } from 'react'
import { useNavigate }   from 'react-router-dom'
import { subjectApi }    from '../../api/subjectApi'
import { aiApi }         from '../../api/aiApi'
import Loader            from '../../components/Loader'
import toast             from 'react-hot-toast'

const DIFFICULTIES    = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
const QUESTION_COUNTS = [5, 10, 15, 20]

const diffStyle = {
  BEGINNER:     'border-green-400 bg-green-50 text-green-700',
  INTERMEDIATE: 'border-yellow-400 bg-yellow-50 text-yellow-700',
  ADVANCED:     'border-red-400 bg-red-50 text-red-700',
}

export default function AiQuestionGenerator() {
  const navigate = useNavigate()

  const [subjects,       setSubjects]       = useState([])
  const [selectedSub,    setSelectedSub]    = useState(null)
  const [topics,         setTopics]         = useState([])
  const [selectedTopics, setSelectedTopics] = useState([])
  const [difficulty,     setDifficulty]     = useState('INTERMEDIATE')
  const [count,          setCount]          = useState(10)
  const [loadingSubs,    setLoadingSubs]    = useState(true)
  const [loadingTopics,  setLoadingTopics]  = useState(false)
  const [generating,     setGenerating]     = useState(false)
  const [progress,       setProgress]       = useState('')

  useEffect(() => {
    subjectApi.getAll()
      .then(res => setSubjects(res.data.data || []))
      .finally(() => setLoadingSubs(false))
  }, [])

  async function selectSubject(sub) {
    setSelectedSub(sub)
    setSelectedTopics([])
    setLoadingTopics(true)
    try {
      const res = await subjectApi.getTopics(sub.id)
      setTopics(res.data.data || [])
    } finally { setLoadingTopics(false) }
  }

  function toggleTopic(id) {
    setSelectedTopics(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    )
  }

  async function handleGenerate() {
    if (selectedTopics.length === 0) { toast.error('Select at least one topic'); return }
    setGenerating(true)
    setProgress('Asking Gemini to generate questions…')

    try {
      const res = await aiApi.generateQuestions({
        topicIds:   selectedTopics,
        difficulty,
        count,
      })
      const test = res.data.data
      setProgress('Questions ready! Starting test…')
      setTimeout(() => navigate(`/quiz/${test.testId}`, { state: { test } }), 500)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed. Check Gemini API key.')
      setGenerating(false)
      setProgress('')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600
                          flex items-center justify-center text-white text-lg">
            ✨
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI Question Generator</h1>
            <p className="text-sm text-gray-500">Powered by Google Gemini</p>
          </div>
        </div>
        <p className="text-gray-500 text-sm mt-2">
          Select a subject and topics — Gemini will create fresh MCQs and start a test instantly.
        </p>
      </div>

      {/* Step 1 — Subject */}
      <section className="card p-5 mb-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          <span className="text-primary-600 mr-2">01</span> Choose subject
        </h2>
        {loadingSubs ? <Loader /> : (
          <div className="flex flex-wrap gap-2">
            {subjects.map(sub => (
              <button key={sub.id} onClick={() => selectSubject(sub)}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition ${
                  selectedSub?.id === sub.id
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300'
                }`}>
                {sub.name}
              </button>
            ))}
            {subjects.length === 0 && (
              <p className="text-sm text-gray-400">No subjects in DB. Admin must add them first.</p>
            )}
          </div>
        )}
      </section>

      {/* Step 2 — Topics */}
      {selectedSub && (
        <section className="card p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700">
              <span className="text-primary-600 mr-2">02</span>
              Pick topics from {selectedSub.name}
            </h2>
            {topics.length > 0 && (
              <button
                onClick={() =>
                  setSelectedTopics(
                    selectedTopics.length === topics.length ? [] : topics.map(t => t.id)
                  )
                }
                className="text-xs text-primary-600 hover:underline font-medium"
              >
                {selectedTopics.length === topics.length ? 'Deselect all' : 'Select all'}
              </button>
            )}
          </div>
          {loadingTopics ? <Loader /> : (
            <div className="flex flex-wrap gap-2">
              {topics.map(t => (
                <button key={t.id} onClick={() => toggleTopic(t.id)}
                  className={`px-3 py-1.5 rounded-full border text-sm transition ${
                    selectedTopics.includes(t.id)
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-primary-300'
                  }`}>
                  {selectedTopics.includes(t.id) ? '✓ ' : ''}{t.name}
                </button>
              ))}
              {topics.length === 0 && (
                <p className="text-sm text-gray-400">No topics for this subject yet.</p>
              )}
            </div>
          )}
          {selectedTopics.length > 0 && (
            <p className="text-xs text-primary-600 mt-2 font-medium">
              {selectedTopics.length} topic{selectedTopics.length > 1 ? 's' : ''} selected
            </p>
          )}
        </section>
      )}

      {/* Step 3 — Difficulty and count */}
      {selectedSub && (
        <section className="card p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">
            <span className="text-primary-600 mr-2">03</span> Configure
          </h2>
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-gray-500 mb-2 font-medium">Difficulty</p>
              <div className="flex flex-col gap-2">
                {DIFFICULTIES.map(d => (
                  <button key={d} onClick={() => setDifficulty(d)}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium text-left transition ${
                      difficulty === d ? diffStyle[d] : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}>
                    {d.charAt(0) + d.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-2 font-medium">Number of questions</p>
              <div className="flex flex-col gap-2">
                {QUESTION_COUNTS.map(n => (
                  <button key={n} onClick={() => setCount(n)}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition ${
                      count === n
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}>
                    {n} questions
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Generate button */}
      {selectedSub && (
        <div>
          {generating ? (
            <div className="card p-6 text-center">
              <div className="flex justify-center mb-3">
                <div className="w-8 h-8 border-2 border-violet-600 border-t-transparent
                                rounded-full animate-spin" />
              </div>
              <p className="text-sm font-medium text-gray-700">{progress}</p>
              <p className="text-xs text-gray-400 mt-1">
                Gemini is generating {count} questions — usually takes 5–15 seconds
              </p>
            </div>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={selectedTopics.length === 0}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600
                         text-white font-semibold text-sm hover:from-violet-700 hover:to-indigo-700
                         transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              ✨ Generate {count} AI questions and start test
            </button>
          )}
          {selectedTopics.length === 0 && !generating && (
            <p className="text-center text-xs text-gray-400 mt-2">
              Select at least one topic to enable generation
            </p>
          )}
        </div>
      )}

      {/* Info box */}
      <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
        <p className="font-semibold mb-1">💡 How it works</p>
        <p>Questions are generated fresh by Gemini each time. They are saved to your database
           so you can retake them later. You need a valid Gemini API key in
           <code className="bg-amber-100 px-1 rounded mx-1">application.properties</code>.</p>
      </div>
    </div>
  )
}
