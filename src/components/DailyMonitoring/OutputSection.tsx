import type React from 'react'
import { useMemo } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts'
import type { MachineSummary } from '@/features/DailyMonitoring/types/DailyMonitoring'

interface OutputSectionProps {
  data: MachineSummary[]
  mode: 'highest' | 'lowest'
  onSelect?: (machine: MachineSummary) => void
}

const OutputSection: React.FC<OutputSectionProps> = ({
  data,
  mode,
  onSelect,
}) => {

 const chartData = useMemo(() => {
  const withRate = data.map((m) => ({
    machine: m.machineName,
    operationRate:
      ((m.dayRatioOperation ?? 0) + (m.nightRatioOperation ?? 0)) / 2,
    raw: m, // 🔑 SIMPAN DATA ASLI
  }))

  const sorted = withRate.sort((a, b) =>
    mode === 'highest'
      ? b.operationRate - a.operationRate
      : a.operationRate - b.operationRate,
  )

  return sorted.slice(0, 10)
}, [data, mode])


  const title =
    mode === 'highest'
      ? 'Top 10 Highest Operation Rate'
      : 'Top 10 Lowest Operation Rate'

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <h2 className="text-sm font-semibold text-slate-100 mb-1">{title}</h2>
      <p className="text-xs text-slate-400 mb-4">
        Average operation rate per machine (day & night)
      </p>

      <div className="h-64 rounded-xl border border-slate-800 bg-slate-950/40 px-2 py-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 20, left: -20, bottom: 30 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis
              dataKey="machine"
              tick={{ fill: '#9ca3af', fontSize: 11 }}
              axisLine={{ stroke: '#4b5563' }}
              tickLine={{ stroke: '#4b5563' }}
              angle={-30}
              textAnchor="end"
              height={50}
            />
            <YAxis
              tick={{ fill: '#9ca3af', fontSize: 11 }}
              axisLine={{ stroke: '#4b5563' }}
              tickLine={{ stroke: '#4b5563' }}
              tickFormatter={(value) => `${(value).toFixed(0)}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#020617',
                border: '1px solid #1f2937',
                borderRadius: 8,
                fontSize: 12,
              }}
              labelStyle={{ color: '#e5e7eb' }}
              itemStyle={{ color: '#38bdf8' }}
              formatter={(value) =>
                typeof value === 'number' ? `${value.toFixed(2)}%` : ''
              }
            />
            <Bar
  dataKey="operationRate"
  fill={mode === 'highest' ? '#38bdf8' : '#f87171'}
  radius={[6, 6, 0, 0]}
  maxBarSize={40}
  cursor="pointer"
  onClick={(payload) => {
  const data = payload?.payload as { raw?: MachineSummary }
  if (data?.raw) {
    onSelect?.(data.raw)
  }
}}

>
  <LabelList
    dataKey="operationRate"
    position="top"
    content={({ value, x, y }) => (
      <text
        x={x}
        y={y}
        dy={-4}
        fill="#e5e7eb"
        fontSize={11}
        fontWeight={600}
        textAnchor="middle"
      >
        {typeof value === 'number' ? `${value.toFixed(1)}%` : ''}
      </text>
    )}
  />
</Bar>

          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default OutputSection
