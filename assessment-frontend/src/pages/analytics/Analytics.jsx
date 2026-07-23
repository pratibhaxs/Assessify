import { useEffect, useState } from 'react'
import { analyticsApi } from '../../api/analyticsApi'
import { Link } from 'react-router-dom'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import Loader from '../../components/Loader'

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
)

export default function Analytics() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.get()
      .then(res => setData(res.data.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader fullscreen />

  if (!data || data.totalTestsTaken === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-4xl mb-3">📊</p>
        <h2 className="text-xl font-semibold text-gray-700">No data yet</h2>
        <p className="text-gray-400 mt-1">Take some tests to see your analytics here.</p>
        <Link to="/assessment" className="btn-primary inline-block mt-5">Start a test</Link>
      </div>
    )
  }

  const trendDataset = {
    labels: data.scoreTrend.map((_, i) => `Test ${i + 1}`),
    datasets: [{
      label: 'Score %',
      data: data.scoreTrend.map(t => t.score),
      borderColor: '#6366f1',
      backgroundColor: 'rgba(99,102,241,0.1)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#6366f1',
    }]
  }

  const topicLabels  = Object.keys(data.topicAccuracy)
  const topicDataset = {
    labels: topicLabels,
    datasets: [{
      label: 'Accuracy %',
      data: Object.values(data.topicAccuracy),
      backgroundColor: Object.values(data.topicAccuracy).map(v =>
        v >= 70 ? 'rgba(34,197,94,0.7)' : v >= 40 ? 'rgba(234,179,8,0.7)' : 'rgba(239,68,68,0.7)'
      ),
      borderRadius: 6,
    }]
  }

  const diffDataset = {
    labels: Object.keys(data.difficultyBreakdown),
    datasets: [{
      data: Object.values(data.difficultyBreakdown),
      backgroundColor: ['rgba(34,197,94,0.8)', 'rgba(234,179,8,0.8)', 'rgba(239,68,68,0.8)'],
      borderWidth: 2,
      borderColor: '#fff',
    }]
  }

  const chartOpts = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { min: 0, max: 100 } }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">Analytics</h1>
      <p className="text-gray-500 text-sm mb-6">Your performance overview</p>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        {[
          { label: 'Tests taken',  value: data.totalTestsTaken        },
          { label: 'Questions',    value: data.totalQuestionsAttempted },
          { label: 'Avg score',    value: `${data.averageScore}%`     },
          { label: 'Best score',   value: `${data.bestScore}%`        },
          { label: 'Accuracy',     value: `${data.overallAccuracy}%`  },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className="text-xl font-bold text-primary-600">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Score trend */}
      {data.scoreTrend.length > 1 && (
        <div className="card p-4 sm:p-6 mb-4 sm:mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Score progression</h2>
          <div className="overflow-x-auto">
            <div className="min-w-[300px]">
              <Line data={trendDataset} options={chartOpts} height={80} />
            </div>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4 mb-4 sm:mb-6">
        {/* Topic accuracy */}
        {topicLabels.length > 0 && (
          <div className="sm:col-span-2 card p-4 sm:p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Topic accuracy</h2>
            <div className="overflow-x-auto">
              <div className="min-w-[250px]">
                <Bar data={topicDataset} options={{
                  ...chartOpts,
                  scales: {
                    y: { min: 0, max: 100, ticks: { callback: v => `${v}%` } },
                    x: { ticks: { maxRotation: 45, font: { size: 11 } } }
                  }
                }} />
              </div>
            </div>
          </div>
        )}

        {/* Difficulty doughnut */}
        {Object.keys(data.difficultyBreakdown).length > 0 && (
          <div className="card p-4 sm:p-6 flex flex-col">
            <h2 className="font-semibold text-gray-900 mb-4">By difficulty</h2>
            <div className="flex-1 flex items-center justify-center max-h-48 sm:max-h-none">
              <Doughnut data={diffDataset} options={{
                plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } }
              }} />
            </div>
          </div>
        )}
      </div>

      {/* Weak topics */}
      {data.weakTopics.length > 0 && (
        <div className="card p-4 sm:p-6 mb-4 sm:mb-6">
          <h2 className="font-semibold text-gray-900 mb-1">⚠️ Weak topics</h2>
          <p className="text-xs text-gray-400 mb-4">Accuracy below 50%</p>
          <div className="space-y-3">
            {data.weakTopics.map(t => (
              <div key={t.topicName}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700 font-medium truncate mr-2">
                    {t.topicName}
                    <span className="text-gray-400 font-normal ml-1 hidden sm:inline">
                      · {t.subjectName}
                    </span>
                  </span>
                  <span className="text-red-500 font-semibold flex-shrink-0">{t.accuracy}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-2 bg-red-400 rounded-full"
                    style={{ width: `${t.accuracy}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strong topics */}
      {data.strongTopics.length > 0 && (
        <div className="card p-4 sm:p-6">
          <h2 className="font-semibold text-gray-900 mb-3">🏆 Strong topics</h2>
          <div className="flex flex-wrap gap-2">
            {data.strongTopics.map(t => (
              <span key={t} className="badge bg-green-100 text-green-700 text-sm px-3 py-1">
                ✓ {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
