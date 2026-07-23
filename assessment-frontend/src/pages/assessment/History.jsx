import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { assessmentApi } from '../../api/assessmentApi'
import Loader from '../../components/Loader'

const diffBadge = {
  BEGINNER:     'bg-green-100 text-green-700',
  INTERMEDIATE: 'bg-yellow-100 text-yellow-700',
  ADVANCED:     'bg-red-100 text-red-700',
}

export default function History() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    assessmentApi.getHistory()
      .then(res => setHistory(res.data.data || []))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader fullscreen />

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">Test history</h1>

      {history.length === 0 ? (
        <div className="card p-10 sm:p-12 text-center text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p className="font-medium text-gray-600">No tests taken yet</p>
          <Link to="/assessment"
            className="btn-primary inline-block mt-4 text-sm">
            Start your first test
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-gray-100">
          {history.map((test, idx) => (
            <div key={test.testId}
              className="flex items-center gap-3 px-4 sm:px-5 py-3.5">

              {/* Rank */}
              <div className="text-xs text-gray-400 font-medium w-5 text-right flex-shrink-0">
                {idx + 1}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`badge ${diffBadge[test.difficulty]}`}>
                    {test.difficulty}
                  </span>
                  <span className={`badge ${
                    test.status === 'COMPLETED'
                      ? 'bg-gray-100 text-gray-600'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {test.status === 'COMPLETED' ? 'Completed' : 'In progress'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(test.startedAt).toLocaleString()}
                </p>
              </div>

              {/* Score */}
              {test.status === 'COMPLETED' && (
                <div className="text-right flex-shrink-0">
                  <p className={`text-base font-bold ${
                    test.scorePercentage >= 70 ? 'text-green-600'
                    : test.scorePercentage >= 40 ? 'text-yellow-600'
                    : 'text-red-500'
                  }`}>
                    {Math.round(test.scorePercentage ?? 0)}%
                  </p>
                </div>
              )}

              {/* Action */}
              <div className="flex-shrink-0">
                {test.status === 'COMPLETED' ? (
                  <Link to={`/result/${test.testId}`}
                    className="btn-secondary text-xs py-1.5 px-3">
                    View
                  </Link>
                ) : (
                  <Link to={`/quiz/${test.testId}`}
                    className="btn-primary text-xs py-1.5 px-3">
                    Resume
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
