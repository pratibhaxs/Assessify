import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { assessmentApi } from '../../api/assessmentApi'
import { useAuth } from '../../context/AuthContext'
import Loader from '../../components/Loader'
import ActivityHeatmap from '../../components/ActivityHeatmap'

const difficultyColors = {
  BEGINNER:     'bg-green-100 text-green-700',
  INTERMEDIATE: 'bg-yellow-100 text-yellow-700',
  ADVANCED:     'bg-red-100 text-red-700',
}

export default function Dashboard() {
  const { user } = useAuth()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    assessmentApi.getHistory()
      .then(res => setHistory(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const completed = history.filter(t => t.status === 'COMPLETED')
  const avgScore  = completed.length
    ? Math.round(completed.reduce((sum, t) => sum + (t.scorePercentage || 0), 0) / completed.length)
    : null

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

      {/* Greeting */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          Hey, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          {user?.university ? `${user.university} · ` : ''}Ready to practice today?
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        {[
          { label: 'Tests taken',  value: completed.length },
          { label: 'Avg score',    value: avgScore !== null ? `${avgScore}%` : '—' },
          { label: 'In progress',  value: history.filter(t => t.status === 'IN_PROGRESS').length },
          { label: 'Best score',   value: completed.length
              ? `${Math.max(...completed.map(t => t.scorePercentage || 0))}%` : '—' },
        ].map(stat => (
          <div key={stat.label} className="card p-4 sm:p-5">
            <p className="text-xl sm:text-2xl font-bold text-primary-600">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Activity heatmap */}
      <div className="mb-6 sm:mb-8">
        <ActivityHeatmap />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-6 sm:mb-8">
        <Link to="/assessment"
          className="card p-5 sm:p-6 flex items-center gap-4
                     hover:border-primary-300 hover:shadow transition group">
          <div className="w-11 h-11 sm:w-12 sm:h-12 bg-primary-100 rounded-xl flex items-center
                          justify-center text-2xl group-hover:bg-primary-200 transition flex-shrink-0">
            📝
          </div>
          <div>
            <p className="font-semibold text-gray-900">Start new test</p>
            <p className="text-sm text-gray-500">Choose topics and difficulty</p>
          </div>
        </Link>

        <Link to="/analytics"
          className="card p-5 sm:p-6 flex items-center gap-4
                     hover:border-primary-300 hover:shadow transition group">
          <div className="w-11 h-11 sm:w-12 sm:h-12 bg-green-100 rounded-xl flex items-center
                          justify-center text-2xl group-hover:bg-green-200 transition flex-shrink-0">
            📊
          </div>
          <div>
            <p className="font-semibold text-gray-900">View analytics</p>
            <p className="text-sm text-gray-500">Track your progress</p>
          </div>
        </Link>
      </div>

      {/* Recent tests */}
      <div>
        <h2 className="text-base font-semibold text-gray-900 mb-3">Recent tests</h2>
        {loading ? <Loader /> : history.length === 0 ? (
          <div className="card p-8 text-center text-gray-400">
            <p className="text-3xl mb-2">🎯</p>
            <p className="font-medium text-gray-600">No tests yet</p>
            <p className="text-sm mt-1">Take your first test to see results here</p>
            <Link to="/assessment" className="btn-primary inline-block mt-4 text-sm">
              Start a test
            </Link>
          </div>
        ) : (
          <div className="card divide-y divide-gray-100">
            {history.slice(0, 6).map(test => (
              <div key={test.testId}
                className="flex items-center justify-between px-4 sm:px-5 py-3 gap-3">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <span className={`badge ${difficultyColors[test.difficulty]} flex-shrink-0`}>
                    {test.difficulty}
                  </span>
                  <span className="text-xs text-gray-400 truncate hidden sm:block">
                    {new Date(test.startedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                  {test.status === 'COMPLETED' && (
                    <span className={`text-sm font-semibold ${
                      test.scorePercentage >= 70 ? 'text-green-600'
                      : test.scorePercentage >= 40 ? 'text-yellow-600'
                      : 'text-red-500'
                    }`}>
                      {Math.round(test.scorePercentage ?? 0)}%
                    </span>
                  )}
                  {test.status === 'COMPLETED' ? (
                    <Link to={`/result/${test.testId}`}
                      className="text-xs text-primary-600 hover:underline font-medium">
                      View →
                    </Link>
                  ) : (
                    <Link to={`/quiz/${test.testId}`}
                      className="text-xs text-yellow-600 hover:underline font-medium">
                      Resume →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
