import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { assessmentApi } from '../../api/assessmentApi'
import { cheatApi }      from '../../api/cheatApi'
import CodeEditor        from '../../components/CodeEditor'
import Loader            from '../../components/Loader'
import toast             from 'react-hot-toast'

const OPTIONS      = ['A', 'B', 'C', 'D']
const optionLabels = { A: 'optionA', B: 'optionB', C: 'optionC', D: 'optionD' }

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0')
  const s = (sec % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function Quiz() {
  const { testId }  = useParams()
  const location    = useLocation()
  const navigate    = useNavigate()

  const [test,        setTest]        = useState(location.state?.test || null)
  const [loading,     setLoading]     = useState(!location.state?.test)
  const [current,     setCurrent]     = useState(0)
  const [answers,     setAnswers]     = useState({})
  const [timeLeft,    setTimeLeft]    = useState(null)
  const [submitting,  setSubmitting]  = useState(false)
  const [qStartTime,  setQStartTime]  = useState(Date.now())
  const [showPalette, setShowPalette] = useState(false)
  const [cheatCount,  setCheatCount]  = useState(0)

  const tabSwitches     = useRef(0)
  const fullscreenExits = useRef(0)
  const pasteAttempts   = useRef(0)
  const copyAttempts    = useRef(0)
  const violations      = useRef([])
  const timerRef        = useRef(null)

  useEffect(() => {
    if (!test) {
      assessmentApi.getResult(testId)
        .then(() => navigate(`/result/${testId}`))
        .catch(() => { setLoading(false); toast.error('Test not found') })
    }
  }, [testId])

  useEffect(() => { if (test) setTimeLeft(test.timeLimitSec) }, [test])

  useEffect(() => {
    if (timeLeft === null) return
    if (timeLeft <= 0) { handleSubmit(true); return }
    timerRef.current = setTimeout(() => setTimeLeft(t => t - 1), 1000)
    return () => clearTimeout(timerRef.current)
  }, [timeLeft])

  // Anti-cheat listeners
  useEffect(() => {
    if (!test) return

    function logViolation(type, details = '') {
      violations.current.push({ type, timestamp: new Date().toISOString(), details })
      setCheatCount(v => v + 1)
    }

    function onVisibilityChange() {
      if (document.hidden) {
        tabSwitches.current++
        logViolation('TAB_SWITCH', `Switch #${tabSwitches.current}`)
        toast.error('⚠️ Tab switch detected!', {
          duration: 3000, style: { background: '#7f1d1d', color: '#fff' }
        })
      }
    }

    function onFullscreenChange() {
      if (!document.fullscreenElement && document.visibilityState === 'visible') {
        fullscreenExits.current++
        logViolation('FULLSCREEN_EXIT', `Exit #${fullscreenExits.current}`)
        toast.error('⚠️ Please stay in fullscreen mode', {
          duration: 3000, style: { background: '#78350f', color: '#fff' }
        })
      }
    }

    function onPaste(e) {
      if (e.target.closest('[data-allow-paste]')) return
      pasteAttempts.current++
      logViolation('PASTE_ATTEMPT', `Attempt #${pasteAttempts.current}`)
      toast.error('⚠️ Paste attempt recorded', {
        duration: 2000, style: { background: '#1e1b4b', color: '#fff' }
      })
    }

    function onCopy() {
      copyAttempts.current++
      logViolation('COPY_ATTEMPT', `Attempt #${copyAttempts.current}`)
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('paste', onPaste)
    document.addEventListener('copy',  onCopy)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('paste', onPaste)
      document.removeEventListener('copy',  onCopy)
    }
  }, [test])

  async function enterFullscreen() {
    try { await document.documentElement.requestFullscreen() } catch {}
  }

  function setMcqOption(option) {
    const qId = test.questions[current].questionId
    const timeTaken = Math.round((Date.now() - qStartTime) / 1000)
    setAnswers(prev => ({ ...prev, [qId]: { ...prev[qId], selectedOption: option, timeTakenSec: timeTaken } }))
  }

  function setWrittenAnswer(value) {
    const qId = test.questions[current].questionId
    setAnswers(prev => ({ ...prev, [qId]: { ...prev[qId], writtenAnswer: value } }))
  }

  function goTo(idx) { setCurrent(idx); setQStartTime(Date.now()); setShowPalette(false) }

  function isAnswered(q) {
    const a = answers[q.questionId]
    if (!a) return false
    if (q.questionType === 'MCQ') return !!a.selectedOption
    return !!a.writtenAnswer?.trim()
  }

  async function handleSubmit(auto = false) {
    if (submitting) return
    clearTimeout(timerRef.current)
    const answeredCount = test.questions.filter(isAnswered).length
    const total = test.questions.length
    if (!auto && answeredCount < total) {
      const ok = window.confirm(`${total - answeredCount} question(s) unanswered. Submit anyway?`)
      if (!ok) return
    }
    setSubmitting(true)
    try {
      const payload = test.questions.map(q => ({
        questionId:     q.questionId,
        selectedOption: answers[q.questionId]?.selectedOption || null,
        writtenAnswer:  answers[q.questionId]?.writtenAnswer  || null,
        timeTakenSec:   answers[q.questionId]?.timeTakenSec   || null,
      }))
      await assessmentApi.submitTest(testId, { answers: payload })

      // Submit cheat report silently
      try {
        await cheatApi.submitReport(testId, {
          tabSwitches:     tabSwitches.current,
          fullscreenExits: fullscreenExits.current,
          pasteAttempts:   pasteAttempts.current,
          copyAttempts:    copyAttempts.current,
          violations:      violations.current,
        })
      } catch {}

      if (document.fullscreenElement) {
        try { await document.exitFullscreen() } catch {}
      }
      navigate(`/result/${testId}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed')
      setSubmitting(false)
    }
  }

  if (loading) return <Loader fullscreen />
  if (!test)   return null

  const question        = test.questions[current]
  const currentAnswer   = answers[question.questionId] || {}
  const urgent          = timeLeft !== null && timeLeft <= 60
  const answeredCount   = test.questions.filter(isAnswered).length
  const totalViolations = tabSwitches.current + fullscreenExits.current +
                          pasteAttempts.current + copyAttempts.current

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <span className="text-sm font-semibold text-gray-700 flex-shrink-0">
              {current + 1}<span className="text-gray-400 font-normal">/{test.questions.length}</span>
            </span>
            <span className="text-xs text-gray-400 hidden sm:block">{answeredCount} answered</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {totalViolations > 0 && (
              <span className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg
                               bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
                ⚠️ {totalViolations}
              </span>
            )}
            {timeLeft !== null && (
              <span className={`font-mono text-sm font-semibold px-2 py-0.5 rounded ${
                urgent ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-700'
              }`}>{formatTime(timeLeft)}</span>
            )}
            <button onClick={enterFullscreen} title="Fullscreen"
              className="hidden sm:flex w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200
                         items-center justify-center text-gray-500 transition">⛶</button>
            <button onClick={() => setShowPalette(p => !p)}
              className="lg:hidden w-8 h-8 rounded-lg bg-gray-100 flex items-center
                         justify-center text-xs font-semibold text-gray-600">≡</button>
            <button onClick={() => handleSubmit(false)} disabled={submitting}
              className="btn-primary text-xs sm:text-sm py-1.5 px-3">
              {submitting ? '…' : 'Submit'}
            </button>
          </div>
        </div>
        <div className="h-1 bg-gray-100">
          <div className="h-1 bg-primary-600 transition-all"
            style={{ width: `${((current + 1) / test.questions.length) * 100}%` }} />
        </div>
      </div>

      {/* Fullscreen prompt */}
      {!document.fullscreenElement && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center hidden sm:block">
          <span className="text-xs text-amber-700">
            🔒 For exam integrity,{' '}
            <button onClick={enterFullscreen} className="font-semibold underline">
              enter fullscreen mode
            </button>
          </span>
        </div>
      )}

      {/* Mobile palette */}
      {showPalette && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/30" onClick={() => setShowPalette(false)}>
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-5 max-h-[60vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Palette</p>
            <div className="grid grid-cols-8 gap-2 mb-4">
              {test.questions.map((q, idx) => (
                <button key={q.questionId} onClick={() => goTo(idx)}
                  className={`aspect-square rounded-lg text-xs font-semibold ${
                    idx === current ? 'ring-2 ring-primary-500 bg-primary-600 text-white'
                    : isAnswered(q) ? 'bg-green-500 text-white'
                    :                 'bg-gray-100 text-gray-600'
                  }`}>{idx + 1}</button>
              ))}
            </div>
            {totalViolations > 0 && (
              <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-700">
                ⚠️ {totalViolations} integrity violation(s) recorded
              </div>
            )}
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6
                      lg:grid lg:grid-cols-[1fr_220px] lg:gap-6">

        {/* Question */}
        <div className="card p-4 sm:p-6 mb-4 lg:mb-0">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="badge bg-gray-100 text-gray-600 text-xs">{question.topicName}</span>
            <span className="badge bg-purple-100 text-purple-700 text-xs">{question.difficulty}</span>
            {question.questionType !== 'MCQ' && (
              <span className={`badge text-xs ${
                question.questionType === 'CODING' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
              }`}>{question.questionType}</span>
            )}
          </div>

          <p className="text-sm sm:text-base font-medium text-gray-900 leading-relaxed mb-5">
            {current + 1}. {question.body}
          </p>

          {question.questionType === 'CODING' && question.expectedOutput && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs">
              <span className="font-semibold text-blue-700">Expected output: </span>
              <code className="text-blue-800 font-mono">{question.expectedOutput}</code>
            </div>
          )}

          {question.questionType === 'MCQ' && (
            <div className="space-y-2 sm:space-y-3">
              {OPTIONS.map(opt => {
                const text = question[optionLabels[opt]]
                if (!text) return null
                const isSelected = currentAnswer.selectedOption === opt
                return (
                  <button key={opt} onClick={() => setMcqOption(opt)}
                    className={`w-full text-left flex items-start gap-3 px-3 sm:px-4 py-2.5 sm:py-3
                      rounded-xl border text-sm transition-all active:scale-[0.99] ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50 text-primary-900 font-medium'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300'
                    }`}>
                    <span className={`flex-shrink-0 w-6 h-6 rounded-full border flex items-center
                      justify-center text-xs font-semibold mt-0.5 ${
                      isSelected ? 'bg-primary-600 border-primary-600 text-white' : 'border-gray-300 text-gray-500'
                    }`}>{opt}</span>
                    {text}
                  </button>
                )
              })}
            </div>
          )}

          {question.questionType === 'DESCRIPTIVE' && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">Your answer</label>
              <textarea value={currentAnswer.writtenAnswer || ''}
                onChange={e => setWrittenAnswer(e.target.value)}
                className="input-field min-h-[140px] resize-y text-sm"
                placeholder="Write your answer here…" />
            </div>
          )}

          {question.questionType === 'CODING' && (
            <div data-allow-paste>
              <CodeEditor
                value={currentAnswer.writtenAnswer || ''}
                onChange={val => setWrittenAnswer(val)}
                codeTemplate={question.codeTemplate}
              />
            </div>
          )}

          <div className="flex justify-between mt-6">
            <button onClick={() => goTo(current - 1)} disabled={current === 0}
              className="btn-secondary text-sm disabled:opacity-40 min-w-[90px]">← Previous</button>
            {current < test.questions.length - 1 ? (
              <button onClick={() => goTo(current + 1)} className="btn-primary text-sm min-w-[90px]">Next →</button>
            ) : (
              <button onClick={() => handleSubmit(false)} disabled={submitting}
                className="btn-primary text-sm bg-green-600 hover:bg-green-700 min-w-[90px]">
                {submitting ? '…' : 'Finish'}
              </button>
            )}
          </div>
        </div>

        {/* Desktop sidebar */}
        <div className="hidden lg:block">
          <div className="card p-4 sticky top-24 space-y-4">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Palette</p>
              <div className="grid grid-cols-5 gap-1.5">
                {test.questions.map((q, idx) => (
                  <button key={q.questionId} onClick={() => goTo(idx)}
                    className={`w-full aspect-square rounded-md text-xs font-semibold transition ${
                      idx === current  ? 'ring-2 ring-primary-500 bg-primary-600 text-white'
                      : isAnswered(q) && q.questionType !== 'MCQ' ? 'bg-orange-400 text-white'
                      : isAnswered(q)  ? 'bg-green-500 text-white'
                      :                  'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}>{idx + 1}</button>
                ))}
              </div>
              <div className="space-y-1.5 mt-3 text-xs text-gray-500">
                <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-green-500" />MCQ answered</div>
                <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-orange-400" />Code answered</div>
                <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-gray-200" />Not answered</div>
              </div>
            </div>

            {/* Anti-cheat panel */}
            <div className={`p-3 rounded-xl border text-xs ${
              totalViolations === 0 ? 'bg-green-50 border-green-200'
              : totalViolations < 4  ? 'bg-yellow-50 border-yellow-200'
              :                        'bg-red-50 border-red-200'
            }`}>
              <p className={`font-semibold mb-2 ${
                totalViolations === 0 ? 'text-green-700'
                : totalViolations < 4  ? 'text-yellow-700'
                :                        'text-red-700'
              }`}>
                {totalViolations === 0 ? '✅ No violations' : `⚠️ ${totalViolations} violation(s)`}
              </p>
              <div className="space-y-1 text-gray-600">
                <div className="flex justify-between">
                  <span>Tab switches</span>
                  <span className={tabSwitches.current > 0 ? 'text-red-600 font-semibold' : ''}>{tabSwitches.current}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fullscreen exits</span>
                  <span className={fullscreenExits.current > 0 ? 'text-red-600 font-semibold' : ''}>{fullscreenExits.current}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paste attempts</span>
                  <span className={pasteAttempts.current > 0 ? 'text-red-600 font-semibold' : ''}>{pasteAttempts.current}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
