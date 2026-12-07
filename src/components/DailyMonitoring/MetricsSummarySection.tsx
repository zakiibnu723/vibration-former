import type React from "react"

interface DailyMetricsProps {
  totalTarget: number
  totalOutput: number
  operationRate: number
}

const colorMap: Record<string, string> = {
  sky: 'bg-sky-900/80 border-sky-700/70 text-sky-50',
  slate: 'bg-slate-800/80 border-slate-600/70 text-slate-50',
  teal: 'bg-teal-900/80 border-teal-700/70 text-teal-50',
}

const Card = ({
  label,
  value,
  color,
}: {
  label: string
  value: string | number
  color: string
}) => (
  <div className={`rounded-2xl px-4 py-3 border ${colorMap[color]}`}>
    <p className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-1">
      {label}
    </p>
    <p className="text-4xl font-bold">{value}</p>
  </div>
)

const MetricsSummarySection: React.FC<DailyMetricsProps> = ({
  totalTarget,
  totalOutput,
  operationRate,
}) => {
  return (
    <div className="grid gap-4">

      <div className="text-xs font-bold uppercase opacity-50">
        Daily Summary
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card label="Daily Target" value={totalTarget} color="sky" />
        <Card label="Daily Output" value={totalOutput} color="slate" />
      </div>

      <div>
        <Card
          label="Daily Operation Rate"
          value={`${operationRate.toFixed(1)}%`}
          color="teal"
        />
      </div>

    </div>
  )
}

export default MetricsSummarySection
