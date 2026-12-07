import React from "react"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"

export interface HourlySlot {
  label: string
  value: number
}

interface ChartProps {
  slots: HourlySlot[]
  dayOutput: number
  nightOutput: number
}

// Chart sederhana dulu
const HourlyOutputChart: React.FC<ChartProps> = ({ slots }) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 mt-4">
      <h3 className="text-sm font-semibold text-slate-100 mb-3">Hourly Output Chart</h3>

      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={slots}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="label" stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" />
          <Tooltip />
          <Line type="monotone" dataKey="value" stroke="#38bdf8" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default HourlyOutputChart
