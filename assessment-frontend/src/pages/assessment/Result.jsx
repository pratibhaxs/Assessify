import { useEffect, useState } from 'react'
import { useParams, Link }      from 'react-router-dom'
import { assessmentApi }        from '../../api/assessmentApi'
import { bookmarkApi }          from '../../api/bookmarkApi'
import { aiApi }                from '../../api/aiApi'
import { cheatApi }             from '../../api/cheatApi'
import Loader                   from '../../components/Loader'
import toast                    from 'react-hot-toast'

const OPTIONS      = ['A', 'B', 'C', 'D']
const optionLabels = { A: 'optionA', B: 'optionB', C: 'optionC', D: 'optionD' }

const diffColors = {
  BEGINNER:     'border-green-400 bg-green-50 text-green-700',
  INTERMEDIATE: 'border-yellow-400 bg-yellow-50 text-yellow-700',
  ADVANCED:     'border-red-400 bg-red-50 text-red-700',
}

function ScoreRing({ pct }) {
  const r = 52, circ = 2 * Math.PI * r
  const dash  = (pct / 100) * circ
  const color = pct >= 70 ? '#22c55e' : pct >= 40 ? '#f59e0b' : '#ef4444'
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#e5e7eb" strokeWidth="12" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="12"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform="rotate(-90 70 70)"
        style={{ transition: 'stroke-dasharray 1s ease' }} />
      <text x="70" y="66" textAnchor="middle" fontSize="22" fontWeight="700" fill={color}>{pct}%</text>
      <text x="70" y="84" textAnchor="middle" fontSize="11" fill="#6b7280">score</text>
    </svg>
  )
}

function ExplainPanel({ q }) {
  const [open,        setOpen]        = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [explanation, setExplanation] = useState(null)

  async function loadExplanation() {
    if (explanation) { setOpen(o => !o); return }
    setOpen(true); setLoading(true)
    try {
      const res = await aiApi.explainAnswer({
        questionBody: q.body, optionA: q.optionA, optionB: q.optionB,
        optionC: q.optionC, optionD: q.optionD,
        correctOption: q.correctOption, selectedOption: q.selectedOption,
        existingExplanation: q.explanation,
      })
      setExplanation(res.data.data)
    } catch { toast.error('AI explanation unavailable'); setOpen(false) }
    finally { setLoading(false) }
  }

  return (
    <div className="mt-3">
      <button onClick={loadExplanation}
        className="flex items-center gap-1.5 text-xs font-medium text-violet-600 hover:text-violet-800 transition">
        <span>✨</span>{open ? 'Hide AI explanation' : 'Explain with AI'}
      </button>
      {open && (
        <div className="mt-2 p-4 bg-violet-50 border border-violet-200 rounded-xl">
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-violet-600">
              <span className="w-4 h-4 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
              Asking Gemini…
            </div>
          ) : explanation ? (
            <div>
              <p className="text-xs font-semibold text-violet-700 mb-2">✨ Step-by-step</p>
              <ol className="space-y-1.5 mb-3">
                {explanation.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-violet-900">
                    <span className="flex-shrink-0 w-4 h-4 rounded-full bg-violet-200 text-violet-700
                                     flex items-center justify-center font-bold mt-0.5">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
              {explanation.summary && (
                <p className="text-xs text-violet-700 font-medium border-t border-violet-200 pt-2">
                  💡 {explanation.summary}
                </p>
              )}
              {explanation.whyWrong && (
                <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded-lg">
                  <p className="text-xs text-red-600"><b>Why {q.selectedOption} is wrong:</b> {explanation.whyWrong}</p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

export default function Result() {
  const { testId } = useParams()
  const [result,      setResult]      = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [expanded,    setExpanded]    = useState({})
  const [bookmarks,   setBookmarks]   = useState({})
  const [nextTopics,  setNextTopics]  = useState(null)
  const [cheatReport, setCheatReport] = useState(null)

  useEffect(() => {
    assessmentApi.getResult(testId)
      .then(res => {
        const data = res.data.data
        setResult(data)
        const bMap = {}
        data.questionResults.forEach(q => { bMap[q.questionId] = q.isBookmarked })
        setBookmarks(bMap)

        const topicNames  = [...new Set(data.questionResults.map(q => q.topicName))]
        const subjectName = data.questionResults[0]?.subjectName || 'General'
        aiApi.getNextTopics({ topicNames, subjectName })
          .then(r => { if (r.data.data?.nextTopics) setNextTopics(r.data.data.nextTopics) })
          .catch(() => {})

        cheatApi.getReport(testId)
          .then(r => { if (r.data.data) setCheatReport(r.data.data) })
          .catch(() => {})
      })
      .finally(() => setLoading(false))
  }, [testId])

  async function toggleBookmark(q) {
    const already = bookmarks[q.questionId]
    try {
      if (already) {
        await bookmarkApi.remove(q.questionId)
        setBookmarks(prev => ({ ...prev, [q.questionId]: false }))
        toast.success('Bookmark removed')
      } else {
        await bookmarkApi.add({ questionId: q.questionId })
        setBookmarks(prev => ({ ...prev, [q.questionId]: true }))
        toast.success('Bookmarked!')
      }
    } catch (err) { toast.error(err.response?.data?.message || 'Failed') }
  }

  if (loading) return <Loader fullscreen />
  if (!result) return <div className="text-center py-20 text-gray-400">Result not found</div>

  const pct   = Math.round(result.scorePercentage)
  const grade = pct >= 80 ? { label: 'Excellent 🎉', color: 'text-green-600' }
              : pct >= 60 ? { label: 'Good 👍',      color: 'text-blue-600' }
              : pct >= 40 ? { label: 'Average 📚',   color: 'text-yellow-600' }
              :             { label: 'Needs work 💪', color: 'text-red-600' }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

      {/* Score */}
      <div className="card p-6 sm:p-8 mb-5 text-center">
        <p className="text-sm text-gray-500 mb-4">Test completed</p>
        <div className="flex justify-center mb-4"><ScoreRing pct={pct} /></div>
        <h1 className={`text-2xl font-bold ${grade.color}`}>{grade.label}</h1>
        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-100">
          <div><p className="text-xl font-bold text-green-600">{result.correctAnswers}</p><p className="text-xs text-gray-500 mt-0.5">Correct</p></div>
          <div><p className="text-xl font-bold text-red-500">{result.wrongAnswers}</p><p className="text-xs text-gray-500 mt-0.5">Wrong</p></div>
          <div><p className="text-xl font-bold text-gray-400">{result.skippedAnswers}</p><p className="text-xs text-gray-500 mt-0.5">Skipped</p></div>
        </div>
      </div>

      {/* Adaptive */}
      {result.adaptiveMessage && (
        <div className={`card p-4 mb-5 border-l-4 flex items-start gap-3 ${
          result.recommendedNextDifficulty === 'ADVANCED' ? 'border-red-400 bg-red-50'
          : result.recommendedNextDifficulty === 'INTERMEDIATE' ? 'border-yellow-400 bg-yellow-50'
          : 'border-green-400 bg-green-50'
        }`}>
          <span className="text-xl">🎯</span>
          <div>
            <p className="text-sm font-semibold text-gray-800">Adaptive suggestion</p>
            <p className="text-sm text-gray-600">{result.adaptiveMessage}</p>
            <Link to="/assessment" className={`inline-block mt-2 text-xs font-medium px-3 py-1 rounded-lg border ${
              diffColors[result.recommendedNextDifficulty] || 'border-gray-200 text-gray-600'
            }`}>Try {result.recommendedNextDifficulty?.toLowerCase()} next →</Link>
          </div>
        </div>
      )}

      {/* Topic accuracy */}
      {Object.keys(result.topicWiseAccuracy).length > 0 && (
        <div className="card p-5 sm:p-6 mb-5">
          <h2 className="font-semibold text-gray-900 mb-4">Topic-wise accuracy</h2>
          <div className="space-y-3">
            {Object.entries(result.topicWiseAccuracy).map(([topic, acc]) => (
              <div key={topic}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700">{topic}</span>
                  <span className={`font-medium ${acc >= 70 ? 'text-green-600' : acc >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>{acc}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-2 rounded-full transition-all ${acc >= 70 ? 'bg-green-500' : acc >= 40 ? 'bg-yellow-400' : 'bg-red-400'}`}
                    style={{ width: `${acc}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next topics */}
      {nextTopics && nextTopics.length > 0 && (
        <div className="card p-5 mb-5">
          <p className="text-sm font-semibold text-gray-900 mb-0.5">📚 What to study next</p>
          <p className="text-xs text-gray-400 mb-3">Based on what you just practiced</p>
          <div className="flex flex-col gap-2">
            {nextTopics.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 px-3 py-2.5 rounded-xl bg-indigo-50 border border-indigo-100">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-500 text-white text-xs font-bold flex items-center justify-center mt-0.5">{idx + 1}</span>
                <div>
                  <p className="text-sm font-semibold text-indigo-900">{item.topic}</p>
                  <p className="text-xs text-indigo-600 mt-0.5">{item.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Anti-cheat report */}
      {cheatReport && (
        <div className={`card p-5 sm:p-6 mb-5 border-l-4 ${
          cheatReport.riskLevel === 'HIGH' ? 'border-red-500'
          : cheatReport.riskLevel === 'MEDIUM' ? 'border-yellow-500'
          : 'border-green-500'
        }`}>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-semibold text-gray-900 flex items-center gap-2 flex-wrap">
                🔒 Test Integrity Report
                <span className={`badge text-xs ${
                  cheatReport.riskLevel === 'HIGH' ? 'bg-red-100 text-red-700'
                  : cheatReport.riskLevel === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700'
                  : 'bg-green-100 text-green-700'
                }`}>{cheatReport.riskLevel} RISK</span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">{cheatReport.summary}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={`text-2xl font-bold ${
                cheatReport.totalViolations === 0 ? 'text-green-600'
                : cheatReport.totalViolations < 4 ? 'text-yellow-600' : 'text-red-600'
              }`}>{cheatReport.totalViolations}</p>
              <p className="text-xs text-gray-400">violations</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Tab switches',     value: cheatReport.tabSwitches,     icon: '🔄' },
              { label: 'Fullscreen exits', value: cheatReport.fullscreenExits, icon: '⛶'  },
              { label: 'Paste attempts',   value: cheatReport.pasteAttempts,   icon: '📋' },
              { label: 'Copy attempts',    value: cheatReport.copyAttempts,    icon: '📄' },
            ].map(s => (
              <div key={s.label} className={`p-3 rounded-xl text-center ${
                s.value > 0 ? 'bg-red-50 border border-red-100' : 'bg-gray-50 border border-gray-100'
              }`}>
                <p className="text-lg mb-0.5">{s.icon}</p>
                <p className={`text-xl font-bold ${s.value > 0 ? 'text-red-600' : 'text-gray-400'}`}>{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            ))}
          </div>

          {cheatReport.violations?.length > 0 && (
            <details className="mt-2">
              <summary className="text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-700">
                View violation log ({cheatReport.violations.length} events)
              </summary>
              <div className="mt-2 max-h-40 overflow-y-auto space-y-1">
                {cheatReport.violations.map((v, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 px-3 py-1.5 rounded-lg">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      v.type === 'TAB_SWITCH' ? 'bg-red-500'
                      : v.type === 'PASTE_ATTEMPT' ? 'bg-purple-500'
                      : v.type === 'COPY_ATTEMPT'  ? 'bg-blue-500' : 'bg-orange-500'
                    }`} />
                    <span className="font-medium">{v.type.replace('_', ' ')}</span>
                    <span className="text-gray-400 ml-auto">{new Date(v.timestamp).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            </details>
          )}

          {cheatReport.totalViolations === 0 && (
            <div className="flex items-center gap-2 text-sm text-green-700">
              <span className="text-lg">✅</span>
              Test completed with full integrity. No violations detected.
            </div>
          )}
        </div>
      )}

      {/* Question review */}
      <div className="card p-5 sm:p-6 mb-5">
        <h2 className="font-semibold text-gray-900 mb-4">Question review</h2>
        <div className="space-y-3">
          {result.questionResults.map((q, idx) => (
            <div key={q.questionId} className="border border-gray-100 rounded-xl overflow-hidden">
              <div className="flex items-start gap-3 p-4">
                <button className="flex-1 flex items-start gap-3 text-left"
                  onClick={() => setExpanded(prev => ({ ...prev, [q.questionId]: !prev[q.questionId] }))}>
                  <span className={`flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center mt-0.5 ${
                    q.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                  }`}>{q.isCorrect ? '✓' : '✗'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 font-medium leading-snug">{idx + 1}. {q.body}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs text-gray-400">{q.topicName}</span>
                      {q.questionType !== 'MCQ' && (
                        <span className="badge bg-purple-100 text-purple-700 text-xs">{q.questionType}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-gray-400 text-xs flex-shrink-0 mt-0.5">
                    {expanded[q.questionId] ? '▲' : '▼'}
                  </span>
                </button>
                <button onClick={() => toggleBookmark(q)}
                  className={`flex-shrink-0 text-lg transition-all hover:scale-110 ${
                    bookmarks[q.questionId] ? 'opacity-100' : 'opacity-30 hover:opacity-70'
                  }`}>🔖</button>
              </div>

              {expanded[q.questionId] && (
                <div className="border-t border-gray-100 p-4 space-y-2 bg-gray-50">
                  {q.questionType === 'MCQ' ? (
                    OPTIONS.map(opt => {
                      const text = q[optionLabels[opt]]
                      if (!text) return null
                      const isCorrect  = opt === q.correctOption
                      const isSelected = opt === q.selectedOption
                      return (
                        <div key={opt} className={`flex items-start gap-2 px-3 py-2 rounded-lg text-sm ${
                          isCorrect ? 'bg-green-50 border border-green-200'
                          : isSelected ? 'bg-red-50 border border-red-200'
                          : 'bg-white border border-gray-100'
                        }`}>
                          <span className={`font-semibold text-xs flex-shrink-0 mt-0.5 ${
                            isCorrect ? 'text-green-700' : isSelected ? 'text-red-600' : 'text-gray-400'
                          }`}>{opt}.</span>
                          <span className={isCorrect ? 'text-green-800' : isSelected ? 'text-red-700' : 'text-gray-600'}>
                            {text}
                            {isCorrect  && <span className="ml-2 text-xs text-green-600 font-medium">✓ Correct</span>}
                            {isSelected && !isCorrect && <span className="ml-2 text-xs text-red-500">Your answer</span>}
                          </span>
                        </div>
                      )
                    })
                  ) : (
                    <div className="space-y-2">
                      {q.writtenAnswer && (
                        <div className="p-3 bg-gray-900 rounded-lg">
                          <p className="text-xs text-gray-400 mb-1">Your answer</p>
                          <pre className="text-green-300 font-mono text-sm whitespace-pre-wrap">{q.writtenAnswer}</pre>
                        </div>
                      )}
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-xs text-green-700 font-medium mb-1">Model answer</p>
                        <pre className="text-green-800 font-mono text-sm whitespace-pre-wrap">{q.correctOption}</pre>
                      </div>
                    </div>
                  )}
                  {q.explanation && (
                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                      <p className="text-xs font-medium text-blue-700 mb-0.5">Explanation</p>
                      <p className="text-xs text-blue-800">{q.explanation}</p>
                    </div>
                  )}
                  <ExplainPanel q={q} />
                  {!q.selectedOption && !q.writtenAnswer && (
                    <p className="text-xs text-gray-400 italic">You skipped this question</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 flex-wrap">
        <Link to="/assessment" className="btn-primary">Take another test</Link>
        <Link to="/syllabus"   className="btn-secondary">📄 Syllabus test</Link>
        <Link to="/analytics"  className="btn-secondary">Analytics</Link>
        <Link to="/bookmarks"  className="btn-secondary">Bookmarks</Link>
        <Link to="/dashboard"  className="btn-secondary">Dashboard</Link>
      </div>
    </div>
  )
}
