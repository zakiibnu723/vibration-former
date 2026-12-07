import { useEffect, useRef } from 'react'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts'

type Props = {
  rows: any[]
  showDay?: boolean
  showNight?: boolean
  showBoth?: boolean
}

function parseDotNetDate(dateStr: string) {
  const ms = parseInt(dateStr.replace(/\/Date\((\d+)\)\//, '$1'))
  return new Date(ms)
}

const ButtonTrend5MonthChart = ({
  rows,
  showDay = true,
  showNight = true,
  showBoth = true
}: Props) => {

  const map: any = {}

  const safeRows = Array.isArray(rows) ? rows : []

  safeRows.forEach((r: any) => {

    if (!map[r.WorkDate]) {

      const d = parseDotNetDate(r.WorkDate)

      map[r.WorkDate] = {
        date: d.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short'
        }),
        ts: d.getTime(),
        DAY: null,
        NIGHT: null,
        BOTH: null
      }

    }

    map[r.WorkDate][r.SHIFT_NAME] = Math.min(Number(r.ACHIEVEMENT), 200)

  })

  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setTimeout(() => {
      if (scrollRef.current) {
        const el = scrollRef.current
        el.scrollLeft = el.scrollWidth - el.clientWidth
      }
    }, 150)
  }, [rows])
  const data = Object.values(map).sort(
    (a: any, b: any) => a.ts - b.ts
  )

  return (

    <div className="h-80 rounded-xl border border-slate-800 bg-slate-950/40 p-4">

      <div className="text-sm text-slate-300 mb-2">
        Last 5 Months
      </div>

      <div ref={scrollRef} className="w-full overflow-x-auto">
        <div style={{ minWidth: data.length * 70, minHeight: 260 }}>

          <ResponsiveContainer width="100%" height={260}>

            <LineChart data={data}>

              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />

              <XAxis
                dataKey="date"
                angle={-35}
                textAnchor="end"
                height={60}
                interval={0}
              />

              <YAxis
                domain={[0, 50]}
                tickFormatter={(value) =>
                  typeof value === 'number'
                    ? `${value.toFixed(0)}%`
                    : ''
                }
              />

              <Tooltip
                formatter={(value) =>
                  typeof value === 'number'
                    ? `${value.toFixed(2)}%`
                    : ''
                }
              />

              <Legend />

              {showDay && (
                <Line
                  type="monotone"
                  dataKey="DAY"
                  stroke="#38bdf8"
                  strokeWidth={2}
                />
              )}

              {showNight && (
                <Line
                  type="monotone"
                  dataKey="NIGHT"
                  stroke="#f97316"
                  strokeWidth={2}
                />
              )}

              {showBoth && (
                <Line
                  type="monotone"
                  dataKey="BOTH"
                  stroke="#22c55e"
                  strokeWidth={2}
                />
              )}

            </LineChart>

          </ResponsiveContainer>

        </div>
      </div>

    </div>
  )
}

export default ButtonTrend5MonthChart