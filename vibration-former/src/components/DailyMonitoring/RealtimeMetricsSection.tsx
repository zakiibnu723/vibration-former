// src/components/DailyMonitoring/RealtimeMetricsSection.tsx
import type React from "react"

interface Props {
  shift: "DAY" | "NIGHT"
  target: number
  currentOutput: number
  hourlyTarget: number
  realtimeTarget: number
  avgHourly: number
  operationRate: number
  remaining: number
}

const Card = ({ label, value, color }: any) => (
  <div className={`rounded-2xl px-4 py-3 border ${color}`}>
    <p className="text-xs opacity-70 mb-1">{label}</p>
    <p className="text-3xl font-bold">{value}</p>
  </div>
)

const RealtimeMetricsSection: React.FC<Props> = ({
  shift,
  target,
  currentOutput,
  hourlyTarget,
  realtimeTarget,
  avgHourly,
  operationRate,
  remaining
}) => {
  return (
    <div className="grid gap-4">

      <div className="text-xs text-slate-400">
        Active Shift: <span className="font-bold">{shift}</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card label="Shift Target" value={target} color="bg-sky-900/60 border-sky-700" />
        <Card label="Current Output" value={currentOutput} color="bg-slate-900/60 border-slate-700" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card label="Hourly Target" value={hourlyTarget} color="bg-indigo-900/60 border-indigo-700" />
        <Card label="Realtime Target" value={realtimeTarget} color="bg-purple-900/60 border-purple-700" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card label="Avg Hourly" value={avgHourly} color="bg-amber-900/60 border-amber-700" />
        <Card label="Operation Rate" value={`${operationRate.toFixed(1)}%`} color="bg-teal-900/60 border-teal-700" />
      </div>

      <Card label="Remaining" value={remaining} color="bg-red-900/60 border-red-700" />
    </div>
  )
}

export default RealtimeMetricsSection
