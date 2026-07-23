import { useEffect, useState, useCallback } from 'react'
import { useNavigate }    from 'react-router-dom'
import { subjectApi }     from '../../api/subjectApi'
import { assessmentApi }  from '../../api/assessmentApi'
import { confidenceApi }  from '../../api/confidenceApi'
import Loader             from '../../components/Loader'
import toast              from 'react-hot-toast'

const DIFFICULTIES    = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
const QUESTION_COUNTS = [5, 10, 15, 20]

const diffColors = {
  BEGINNER:     'border-green-400 bg-green-50 text-green-700',
  INTERMEDIATE: 'border-yellow-400 bg-yellow-50 text-yellow-700',
  ADVANCED:     'border-red-400 bg-red-50 text-red-700',
}

const levelConfig = {
  new:    { bg: 'bg-gray-100',  text: 'text-gray-500',   border: 'border-gray-200',   dot: 'bg-gray-400'   },
  weak:   { bg: 'bg-red-50',    text: 'text-red-600',    border: 'border-red-200',    dot: 'bg-red-500'    },
  medium: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', dot: 'bg-yellow-500' },
  strong: { bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-200',  dot: 'bg-green-500'  },
}

function ConfidenceBadge({ topic }) {
  const cfg = levelConfig[topic.level] || levelConfig.new
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full ml-1 ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {topic.totalAttempts > 0 ? `${Math.round(topic.scorePct)}%` : 'New'}
    </span>
  )
}

export default function TopicSelector() {
  const navigate = useNavigate()

  const [subjects,       setSubjects]       = useState([])
  const [selectedSub,    setSelectedSub]    = useState(null)
  const [confidenceMap,  setConfidenceMap]  = useState(null)
  const [selectedTopics, setSelectedTopics] = useState([])
  const [difficulty,     setDifficulty]     = useState('INTERMEDIATE')
  const [count,          setCount]          = useState(10)
  const [timeLimit,      setTimeLimit]      = useState(1800)
  const [loadingSubs,    setLoadingSubs]    = useState(true)
  const [loadingConf,    setLoadingConf]    = useState(false)
  const [starting,       setStarting]       = useState(false)
  const [filterLevel,    setFilterLevel]    = useState('all')

  useEffect(() => {
    subjectApi.getAll()
      .then(res => setSubjects(res.data.data || []))
      .finally(() => setLoadingSubs(false))
  }, [])

  const loadConfidence = useCallback(async (sub) => {
    setLoadingConf(true)
    setConfidenceMap(null)
    setSelectedTopics([])
    try {
      const res = await confidenceApi.getForSubject(sub.id)
      setConfidenceMap(res.data.data)
    } catch {
      setConfidenceMap(null)
    } finally {
      setLoadingConf(false)
    }
  }, [])

  function selectSubject(sub) { setSelectedSub(sub); loadConfidence(sub) }
  function toggleTopic(id) {
    setSelectedTopics(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id])
  }

  const topicsWithConfidence = confidenceMap?.topics || []
  const visibleTopics = filterLevel === 'all'
    ? topicsWithConfidence
    : topicsWithConfidence.filter(t => t.level === filterLevel)

  const levelCounts = {
    weak:   topicsWithConfidence.filter(t => t.level === 'weak').length,
    medium: topicsWithConfidence.filter(t => t.level === 'medium').length,
    strong: topicsWithConfidence.filter(t => t.level === 'strong').length,
    new:    topicsWithConfidence.filter(t => t.level === 'new').length,
  }

  function selectWeakTopics() {
    const ids = topicsWithConfidence.filter(t => t.level === 'weak').map(t => t.topicId)
    if (!ids.length) { toast('No weak topics 🎉', { icon: '✅' }); return }
    setSelectedTopics(ids)
    setDifficulty('BEGINNER')
    toast.success(`${ids.length} weak topic(s) selected`)
  }

  async function handleStart() {
    if (!selectedTopics.length) { toast.error('Select at least one topic'); return }
    setStarting(true)
    try {
      const res = await assessmentApi.startTest({
        topicIds: selectedTopics, difficulty, questionCount: count, timeLimitSec: timeLimit,
      })
      navigate(`/quiz/${res.data.data.testId}`, { state: { test: res.data.data } })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start test')
    } finally { setStarting(false) }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Start a new test</h1>
        <p className="text-gray-500 text-sm mt-1">
          Topics are colour-coded by your confidence level
        </p>
      </div>

      {/* Step 1 — Subject */}
      <section className="mb-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
          1 · Choose subject
        </h2>
        {loadingSubs ? <Loader /> : (
          <div className="flex flex-wrap gap-2">
            {subjects.map(sub => (
              <button key={sub.id} onClick={() => selectSubject(sub)}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition
                  active:scale-95 ${
                  selectedSub?.id === sub.id
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300'
                }`}>
                {sub.name}
              </button>
            ))}
            {subjects.length === 0 && (
              <p className="text-sm text-gray-400">No subjects yet. Ask admin to add some.</p>
            )}
          </div>
        )}
      </section>

      {/* Step 2 — Topics */}
      {selectedSub && (
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
              2 · Pick topics
            </h2>
            {!loadingConf && topicsWithConfidence.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={selectWeakTopics}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5
                    rounded-full bg-red-50 border border-red-200 text-red-600 active:scale-95">
                  🔴 Weak ({levelCounts.weak})
                </button>
                <button
                  onClick={() => setSelectedTopics(
                    selectedTopics.length === visibleTopics.length
                      ? [] : visibleTopics.map(t => t.topicId)
                  )}
                  className="text-xs text-primary-600 hover:underline font-medium">
                  {selectedTopics.length === visibleTopics.length ? 'Deselect all' : 'Select all'}
                </button>
              </div>
            )}
          </div>

          {/* Summary row */}
          {!loadingConf && confidenceMap && (
            <div className="flex flex-wrap gap-2 mb-3 text-xs">
              {[
                { label: `${levelCounts.weak} weak`,   color: 'text-red-600',    dot: 'bg-red-500'    },
                { label: `${levelCounts.medium} medium`,color: 'text-yellow-700', dot: 'bg-yellow-500' },
                { label: `${levelCounts.strong} strong`,color: 'text-green-700',  dot: 'bg-green-500'  },
                { label: `${levelCounts.new} new`,     color: 'text-gray-500',   dot: 'bg-gray-400'   },
              ].map(s => (
                <span key={s.label} className={`flex items-center gap-1 ${s.color} font-medium`}>
                  <span className={`w-2 h-2 rounded-full ${s.dot}`} />{s.label}
                </span>
              ))}
            </div>
          )}

          {/* Level filter */}
          {!loadingConf && topicsWithConfidence.length > 0 && (
            <div className="flex gap-1 mb-3 bg-gray-100 rounded-lg p-1 w-fit overflow-x-auto">
              {[
                { key: 'all',    label: 'All' },
                { key: 'weak',   label: '🔴 Weak' },
                { key: 'medium', label: '🟡 Medium' },
                { key: 'strong', label: '🟢 Strong' },
                { key: 'new',    label: '⚪ New' },
              ].map(f => (
                <button key={f.key} onClick={() => setFilterLevel(f.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition whitespace-nowrap ${
                    filterLevel === f.key ? 'bg-white shadow text-gray-900' : 'text-gray-500'
                  }`}>
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {/* Topic pills */}
          {loadingConf ? <Loader /> : (
            <div className="flex flex-wrap gap-2">
              {visibleTopics.map(topic => {
                const isSelected = selectedTopics.includes(topic.topicId)
                const cfg        = levelConfig[topic.level] || levelConfig.new
                return (
                  <button key={topic.topicId} onClick={() => toggleTopic(topic.topicId)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full border
                      text-sm transition-all active:scale-95 ${
                      isSelected
                        ? 'border-primary-500 bg-primary-600 text-white'
                        : `${cfg.border} ${cfg.bg} ${cfg.text} hover:border-primary-300`
                    }`}>
                    {isSelected && <span className="text-xs">✓</span>}
                    <span>{topic.topicName}</span>
                    {!isSelected && <ConfidenceBadge topic={topic} />}
                  </button>
                )
              })}
              {visibleTopics.length === 0 && (
                <p className="text-sm text-gray-400">No topics in this category.</p>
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

      {/* Step 3 — Configure */}
      {selectedSub && !loadingConf && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
            3 · Configure test
          </h2>

          {/* Mobile: accordion-style, Desktop: 3-col grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            {/* Difficulty */}
            <div>
              <p className="text-xs text-gray-500 mb-2 font-medium">Difficulty</p>
              <div className="flex sm:flex-col gap-2">
                {DIFFICULTIES.map(d => (
                  <button key={d} onClick={() => setDifficulty(d)}
                    className={`flex-1 sm:flex-none px-3 py-2 rounded-lg border text-xs sm:text-sm
                      font-medium text-center sm:text-left transition active:scale-95 ${
                      difficulty === d ? diffColors[d] : 'border-gray-200 bg-white text-gray-600'
                    }`}>
                    {d.charAt(0) + d.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Question count */}
            <div>
              <p className="text-xs text-gray-500 mb-2 font-medium">Questions</p>
              <div className="flex sm:flex-col gap-2">
                {QUESTION_COUNTS.map(n => (
                  <button key={n} onClick={() => setCount(n)}
                    className={`flex-1 sm:flex-none px-3 py-2 rounded-lg border text-xs sm:text-sm
                      font-medium text-center transition active:scale-95 ${
                      count === n
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 bg-white text-gray-600'
                    }`}>
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Time limit */}
            <div>
              <p className="text-xs text-gray-500 mb-2 font-medium">Time limit</p>
              <div className="flex sm:flex-col gap-2">
                {[
                  { label: '10 min', val: 600  },
                  { label: '20 min', val: 1200 },
                  { label: '30 min', val: 1800 },
                  { label: '60 min', val: 3600 },
                ].map(opt => (
                  <button key={opt.val} onClick={() => setTimeLimit(opt.val)}
                    className={`flex-1 sm:flex-none px-3 py-2 rounded-lg border text-xs sm:text-sm
                      font-medium text-center transition active:scale-95 ${
                      timeLimit === opt.val
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 bg-white text-gray-600'
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Start button */}
      {selectedSub && !loadingConf && (
        <div className="space-y-2">
          <button onClick={handleStart}
            disabled={starting || selectedTopics.length === 0}
            className="btn-primary w-full sm:w-auto px-8 py-3 text-base disabled:opacity-50">
            {starting ? 'Starting…' : `Start test · ${count} questions`}
          </button>
          <p className="text-xs text-gray-400 flex items-center gap-1">
            <span>✦</span>
            Questions from your bank — Gemini fills in automatically if needed
          </p>
        </div>
      )}
    </div>
  )
}
