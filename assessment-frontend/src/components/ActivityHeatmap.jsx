import { useEffect, useState } from 'react'
import { analyticsApi } from '../api/analyticsApi'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function getColor(count) {
  if (!count || count === 0) return 'bg-gray-100'
  if (count === 1)           return 'bg-green-200'
  if (count <= 3)            return 'bg-green-400'
  return 'bg-green-600'
}

function buildGrid() {
  const today = new Date()
  const days  = []
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    days.push(d.toISOString().split('T')[0])
  }
  const firstDay = new Date(days[0]).getDay()
  const padded   = Array(firstDay).fill(null).concat(days)
  const weeks    = []
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))
  return weeks
}

function getMonthLabels(weeks) {
  const labels = []
  let lastMonth = -1
  weeks.forEach((week, wi) => {
    const firstValid = week.find(d => d !== null)
    if (firstValid) {
      const month = new Date(firstValid).getMonth()
      if (month !== lastMonth) { labels.push({ wi, label: MONTHS[month] }); lastMonth = month }
    }
  })
  return labels
}

export default function ActivityHeatmap() {
  const [data,    setData]    = useState(null)
  const [tooltip, setTooltip] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.getActivity()
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const weeks       = buildGrid()
  const monthLabels = getMonthLabels(weeks)
  const activityMap = data?.activityMap || {}

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
        <div>
          <h2 className="font-semibold text-gray-900">Activity</h2>
          <p className="text-xs text-gray-400 mt-0.5">Quiz activity over the last year</p>
        </div>
        {data && (
          <div className="flex gap-4">
            <div className="text-center">
              <p className="text-lg font-bold text-green-600">{data.currentStreak}</p>
              <p className="text-xs text-gray-400">streak</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-primary-600">{data.bestStreak}</p>
              <p className="text-xs text-gray-400">best</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-gray-700">{data.totalActiveDays}</p>
              <p className="text-xs text-gray-400">active days</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-gray-700">{data.totalTests}</p>
              <p className="text-xs text-gray-400">total tests</p>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-24 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="inline-block min-w-max">
            {/* Month labels */}
            <div className="flex mb-1 ml-6">
              {weeks.map((_, wi) => {
                const found = monthLabels.find(m => m.wi === wi)
                return (
                  <div key={wi} className="w-3 mr-0.5 text-gray-400"
                    style={{ fontSize: '9px', minWidth: '12px' }}>
                    {found ? found.label : ''}
                  </div>
                )
              })}
            </div>

            <div className="flex gap-0.5">
              {/* Day labels */}
              <div className="flex flex-col gap-0.5 mr-1">
                {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((d, i) => (
                  <div key={i} className="h-3 text-gray-400 flex items-center"
                    style={{ fontSize: '9px', width: '16px' }}>{d}</div>
                ))}
              </div>

              {/* Cells */}
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-0.5">
                  {week.map((date, di) => {
                    if (!date) return <div key={di} className="w-3 h-3" />
                    const count = activityMap[date] || 0
                    return (
                      <div key={di}
                        className={`w-3 h-3 rounded-sm cursor-pointer transition-opacity
                          hover:opacity-70 ${getColor(count)}`}
                        onMouseEnter={e => setTooltip({ date, count, x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setTooltip(null)}
                      />
                    )
                  })}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-1 mt-2 justify-end">
              <span className="text-gray-400 mr-1" style={{ fontSize: '10px' }}>Less</span>
              {['bg-gray-100','bg-green-200','bg-green-400','bg-green-600'].map(c => (
                <div key={c} className={`w-3 h-3 rounded-sm ${c}`} />
              ))}
              <span className="text-gray-400 ml-1" style={{ fontSize: '10px' }}>More</span>
            </div>
          </div>
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div className="fixed z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded
                        pointer-events-none shadow-lg"
          style={{ left: tooltip.x + 10, top: tooltip.y - 30 }}>
          {tooltip.count > 0
            ? `${tooltip.count} test${tooltip.count > 1 ? 's' : ''} on ${tooltip.date}`
            : `No tests on ${tooltip.date}`}
        </div>
      )}
    </div>
  )
}
