import { useEffect, useState } from 'react'
import { bookmarkApi } from '../../api/bookmarkApi'
import { Link }        from 'react-router-dom'
import toast           from 'react-hot-toast'
import Loader          from '../../components/Loader'

const OPTIONS      = ['A', 'B', 'C', 'D']
const optionLabels = { A: 'optionA', B: 'optionB', C: 'optionC', D: 'optionD' }

const diffBadge = {
  BEGINNER:     'bg-green-100 text-green-700',
  INTERMEDIATE: 'bg-yellow-100 text-yellow-700',
  ADVANCED:     'bg-red-100 text-red-700',
}

export default function Bookmarks() {
  const [bookmarks,  setBookmarks]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [expanded,   setExpanded]   = useState({})
  const [reviewMode, setReviewMode] = useState(false)
  const [reviewIdx,  setReviewIdx]  = useState(0)
  const [revealed,   setRevealed]   = useState(false)
  const [filterSub,  setFilterSub]  = useState('All')

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const res = await bookmarkApi.getAll()
      setBookmarks(res.data.data || [])
    } finally { setLoading(false) }
  }

  async function removeBookmark(questionId) {
    try {
      await bookmarkApi.remove(questionId)
      setBookmarks(prev => prev.filter(b => b.questionId !== questionId))
      toast.success('Bookmark removed')
    } catch { toast.error('Failed to remove bookmark') }
  }

  const subjects  = ['All', ...new Set(bookmarks.map(b => b.subjectName))]
  const filtered  = filterSub === 'All' ? bookmarks : bookmarks.filter(b => b.subjectName === filterSub)

  // Review mode
  if (reviewMode && filtered.length > 0) {
    const current = filtered[reviewIdx]
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8">
        <div className="flex items-center justify-between mb-5">
          <h1 className="font-bold text-gray-900 text-lg">Review mode</h1>
          <button onClick={() => { setReviewMode(false); setRevealed(false); setReviewIdx(0) }}
            className="btn-secondary text-sm">✕ Exit</button>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <span className="text-sm text-gray-500">{reviewIdx + 1} / {filtered.length}</span>
          <div className="flex-1 h-1.5 bg-gray-100 rounded-full">
            <div className="h-1.5 bg-primary-500 rounded-full transition-all"
              style={{ width: `${((reviewIdx + 1) / filtered.length) * 100}%` }} />
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="flex gap-2 mb-4 flex-wrap">
            <span className="badge bg-gray-100 text-gray-600">{current.topicName}</span>
            <span className={`badge ${diffBadge[current.difficulty]}`}>{current.difficulty}</span>
          </div>
          <p className="text-base font-medium text-gray-900 mb-5">{current.questionBody}</p>

          {current.questionType === 'MCQ' ? (
            <div className="space-y-2 mb-5">
              {OPTIONS.map(opt => {
                const text     = current[optionLabels[opt]]
                if (!text) return null
                const isCorrect = revealed && opt === current.correctOption
                return (
                  <div key={opt} className={`flex gap-3 px-4 py-2.5 rounded-lg border text-sm ${
                    isCorrect ? 'bg-green-50 border-green-300 text-green-800'
                              : 'bg-gray-50 border-gray-200 text-gray-700'
                  }`}>
                    <span className="font-semibold flex-shrink-0">{opt}.</span>
                    {text}
                    {isCorrect && <span className="ml-auto text-xs text-green-600 font-medium">✓</span>}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="mb-5 p-4 bg-gray-50 rounded-lg border">
              {revealed
                ? <p className="text-sm text-gray-800">{current.correctOption}</p>
                : <p className="text-sm text-gray-400 italic">Tap "Reveal answer" to see</p>}
            </div>
          )}

          {!revealed ? (
            <button onClick={() => setRevealed(true)} className="btn-primary text-sm w-full sm:w-auto">
              Reveal answer
            </button>
          ) : (
            <div>
              {current.explanation && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                  <p className="text-xs font-medium text-blue-700 mb-0.5">Explanation</p>
                  <p className="text-xs text-blue-800">{current.explanation}</p>
                </div>
              )}
              <div className="flex gap-2 flex-wrap">
                {reviewIdx > 0 && (
                  <button onClick={() => { setReviewIdx(i => i - 1); setRevealed(false) }}
                    className="btn-secondary text-sm">← Previous</button>
                )}
                {reviewIdx < filtered.length - 1 ? (
                  <button onClick={() => { setReviewIdx(i => i + 1); setRevealed(false) }}
                    className="btn-primary text-sm">Next →</button>
                ) : (
                  <button onClick={() => { setReviewMode(false); setRevealed(false); setReviewIdx(0) }}
                    className="btn-primary text-sm bg-green-600 hover:bg-green-700">
                    ✓ Done
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Bookmarks</h1>
        {filtered.length > 0 && (
          <button onClick={() => { setReviewMode(true); setReviewIdx(0); setRevealed(false) }}
            className="btn-primary text-sm">📖 Review</button>
        )}
      </div>
      <p className="text-gray-500 text-sm mb-5">
        {bookmarks.length} saved question{bookmarks.length !== 1 ? 's' : ''}
      </p>

      {/* Subject filter */}
      {subjects.length > 2 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {subjects.map(s => (
            <button key={s} onClick={() => setFilterSub(s)}
              className={`px-3 py-1 rounded-full border text-xs font-medium transition ${
                filterSub === s
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-gray-600 border-gray-200'
              }`}>
              {s}
            </button>
          ))}
        </div>
      )}

      {loading ? <Loader /> : filtered.length === 0 ? (
        <div className="card p-10 sm:p-12 text-center text-gray-400">
          <p className="text-3xl mb-2">🔖</p>
          <p className="font-medium text-gray-600">No bookmarks yet</p>
          <p className="text-sm mt-1">Bookmark questions from the result page</p>
          <Link to="/assessment" className="btn-primary inline-block mt-4 text-sm">Take a test</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(b => (
            <div key={b.bookmarkId} className="card overflow-hidden">
              <button
                className="w-full flex items-start gap-3 p-4 text-left hover:bg-gray-50 transition"
                onClick={() => setExpanded(prev => ({ ...prev, [b.bookmarkId]: !prev[b.bookmarkId] }))}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="badge bg-gray-100 text-gray-600 text-xs">{b.topicName}</span>
                    <span className={`badge text-xs ${diffBadge[b.difficulty]}`}>{b.difficulty}</span>
                  </div>
                  <p className="text-sm text-gray-800 leading-snug">{b.questionBody}</p>
                </div>
                <span className="text-gray-400 text-xs mt-0.5 flex-shrink-0">
                  {expanded[b.bookmarkId] ? '▲' : '▼'}
                </span>
              </button>

              {expanded[b.bookmarkId] && (
                <div className="border-t border-gray-100 p-4 bg-gray-50 space-y-2">
                  {b.questionType === 'MCQ' ? (
                    OPTIONS.map(opt => {
                      const text = b[optionLabels[opt]]
                      if (!text) return null
                      const isCorrect = opt === b.correctOption
                      return (
                        <div key={opt} className={`flex gap-2 px-3 py-2 rounded-lg text-sm ${
                          isCorrect ? 'bg-green-50 border border-green-200 text-green-800'
                                    : 'bg-white border border-gray-100 text-gray-600'
                        }`}>
                          <span className="font-semibold flex-shrink-0">{opt}.</span>
                          {text}
                          {isCorrect && <span className="ml-auto text-xs font-medium text-green-600">✓</span>}
                        </div>
                      )
                    })
                  ) : (
                    <div className="p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-700">
                      <span className="text-xs text-gray-400 block mb-1">Model answer</span>
                      {b.correctOption}
                    </div>
                  )}
                  {b.explanation && (
                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                      <p className="text-xs font-medium text-blue-700 mb-0.5">Explanation</p>
                      <p className="text-xs text-blue-800">{b.explanation}</p>
                    </div>
                  )}
                  <div className="flex justify-end pt-1">
                    <button onClick={() => removeBookmark(b.questionId)}
                      className="text-xs text-red-500 hover:underline">
                      Remove bookmark
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
