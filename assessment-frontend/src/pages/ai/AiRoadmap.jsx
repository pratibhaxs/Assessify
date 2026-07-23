import { useEffect, useState } from 'react'
import { Link }     from 'react-router-dom'
import { aiApi }    from '../../api/aiApi'
import Loader       from '../../components/Loader'

const priorityConfig = {
  HIGH:   { bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-red-700',    dot: 'bg-red-500',    label: 'High priority'   },
  MEDIUM: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', dot: 'bg-yellow-500', label: 'Medium priority' },
  LOW:    { bg: 'bg-green-50',  border: 'border-green-200',  text: 'text-green-700',  dot: 'bg-green-500',  label: 'Low priority'    },
}

export default function AiRoadmap() {
  const [roadmap,    setRoadmap]    = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => { load() }, [])

  async function load(refresh = false) {
    if (refresh) setRefreshing(true)
    else setLoading(true)
    try {
      const res = await aiApi.getRoadmap()
      setRoadmap(res.data.data)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  if (loading) return <Loader fullscreen />

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600
                          flex items-center justify-center text-white text-lg">
            🗺️
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Study Roadmap</h1>
            <p className="text-sm text-gray-500">AI-generated based on your performance</p>
          </div>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="btn-secondary text-xs flex items-center gap-1.5"
        >
          {refreshing
            ? <span className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
            : '↺'
          }
          Refresh
        </button>
      </div>

      {/* No data state */}
      {!roadmap || roadmap.steps.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-4xl mb-3">📊</p>
          <h2 className="text-lg font-semibold text-gray-700">No roadmap yet</h2>
          <p className="text-gray-400 text-sm mt-1">
            Take a few tests first — your roadmap is generated from your performance data.
          </p>
          <Link to="/assessment" className="btn-primary inline-block mt-4 text-sm">
            Take a test
          </Link>
        </div>
      ) : (
        <>
          {/* Summary card */}
          <div className={`card p-5 mb-6 border-l-4 border-emerald-400 bg-emerald-50 ${
            !roadmap.generated ? 'border-yellow-400 bg-yellow-50' : ''
          }`}>
            <div className="flex items-start gap-3">
              <span className="text-xl">{roadmap.generated ? '🤖' : '📋'}</span>
              <div>
                <p className="text-sm font-semibold text-gray-800 mb-0.5">
                  {roadmap.generated ? 'AI-generated strategy' : 'Basic recommendations'}
                </p>
                <p className="text-sm text-gray-600">{roadmap.summary}</p>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: 'Weak topics',   value: roadmap.weakTopicsCount,   color: 'text-red-600'    },
              { label: 'Medium topics', value: roadmap.mediumTopicsCount, color: 'text-yellow-600' },
              { label: 'Strong topics', value: roadmap.strongTopicsCount, color: 'text-green-600'  },
            ].map(s => (
              <div key={s.label} className="card p-4 text-center">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Roadmap steps */}
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-5 top-6 bottom-6 w-px bg-gray-200" />

            <div className="space-y-4">
              {roadmap.steps.map((step, idx) => {
                const cfg = priorityConfig[step.priority] || priorityConfig.MEDIUM
                return (
                  <div key={idx} className="relative flex gap-4">

                    {/* Step circle */}
                    <div className={`flex-shrink-0 w-10 h-10 rounded-full border-2 ${cfg.border}
                      ${cfg.bg} flex items-center justify-center z-10`}>
                      <span className={`text-sm font-bold ${cfg.text}`}>{idx + 1}</span>
                    </div>

                    {/* Step content */}
                    <div className={`flex-1 card p-5 ${cfg.bg} ${cfg.border} border`}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-gray-900 text-sm">{step.topic}</h3>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                          <span className={`text-xs font-medium ${cfg.text}`}>{cfg.label}</span>
                        </div>
                      </div>

                      <p className="text-sm text-gray-600 mb-3">{step.reason}</p>

                      <div className="flex items-center gap-3 mb-3">
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          ⏱ {step.estimatedTime}
                        </span>
                      </div>

                      {/* Resources */}
                      {step.resources && step.resources.length > 0 && (
                        <div className="border-t border-gray-200 pt-3 mt-1">
                          <p className="text-xs font-medium text-gray-500 mb-1.5">
                            Suggestions
                          </p>
                          <ul className="space-y-1">
                            {step.resources.map((r, i) => (
                              <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                                <span className="text-gray-400 mt-0.5 flex-shrink-0">→</span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Practice button */}
                      <div className="mt-3">
                        <Link
                          to="/assessment"
                          className="inline-flex items-center gap-1 text-xs font-medium
                            text-primary-600 hover:underline"
                        >
                          Practice this topic →
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
