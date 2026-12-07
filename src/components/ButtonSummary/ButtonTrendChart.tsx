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
  if (!dateStr) return null

  const match = dateStr.match(/\/Date\((\d+)\)\//)

  if (match) {
    return new Date(Number(match[1]))
  }

  return new Date(dateStr)
}

const ButtonTrendChart = ({
  rows,
  showDay = true,
  showNight = true,
  showBoth = true
}: Props) => {

  if (!Array.isArray(rows)) {
    return (
      <div className="h-80 rounded-xl border border-red-800 bg-red-950/30 p-4 text-red-300">
        Invalid trend data
      </div>
    )
  }

  const map: any = {}

  rows.forEach((r: any) => {
    if (!r?.WorkDate || !r?.SHIFT_NAME) return

    if (!map[r.WorkDate]) {
      const d = parseDotNetDate(r.WorkDate)

      map[r.WorkDate] = {
        date: d && !isNaN(d.getTime())
          ? d.toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short'
            })
          : String(r.WorkDate),
        ts: d && !isNaN(d.getTime()) ? d.getTime() : 0,
        DAY: null,
        NIGHT: null,
        BOTH: null
      }
    }

    map[r.WorkDate][r.SHIFT_NAME] =
      r.ACHIEVEMENT == null ? null : Number(r.ACHIEVEMENT)
  })

  const data = Object.values(map).sort(
    (a: any, b: any) => a.ts - b.ts
  )

  return (
    <div className="h-80 min-h-80 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />

          <XAxis dataKey="date" />

          <YAxis
            domain={[0, 100]}
            tickFormatter={(value) =>
              typeof value === 'number' ? `${value}%` : ''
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
              connectNulls
            />
          )}

          {showNight && (
            <Line
              type="monotone"
              dataKey="NIGHT"
              stroke="#f97316"
              strokeWidth={2}
              connectNulls
            />
          )}

          {showBoth && (
            <Line
              type="monotone"
              dataKey="BOTH"
              stroke="#22c55e"
              strokeWidth={2}
              connectNulls
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default ButtonTrendChart