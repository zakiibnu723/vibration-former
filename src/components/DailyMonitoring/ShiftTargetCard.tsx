import type React from "react"

interface ShiftTargetCardProps {
  title: string
  target: number            // Daily target
  output: number
  realtimeTarget?: number | null
  showRealtime?: boolean
  avgHourly?: number
}

const ShiftTargetCard: React.FC<ShiftTargetCardProps> = ({
  title,
  target,
  output,
  realtimeTarget,
  showRealtime = false,
  avgHourly,
}) => {

  const hasRealtime =
    showRealtime && typeof realtimeTarget === "number" && realtimeTarget > 0

  // target yang DIPAKAI untuk hitungan
  const usedTarget = hasRealtime ? realtimeTarget! : target

  const operationRate =
    usedTarget > 0 ? (output / usedTarget) * 100 : 0

  const operationRateText = operationRate.toFixed(1)

  const progressWidth = Math.min(
    usedTarget > 0 ? (output / usedTarget) * 100 : 0,
    100
  )

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <h3 className="text-sm font-semibold text-slate-100 mb-3">{title}</h3>

      {/* GRID */}
      <div className="grid grid-cols-3 gap-3 text-center">

        {/* TARGET (POSISI ATAS KIRI) */}
        <div className="rounded-lg bg-sky-800/40 border border-sky-700/40 p-2">
          <p className="text-[11px] text-slate-300">
            {hasRealtime ? "Realtime Target" : "Daily Target"}
          </p>
          <p className="text-lg font-semibold text-sky-300">
            {usedTarget}
          </p>
        </div>

        {/* OUTPUT */}
        <div className="rounded-lg bg-purple-800/40 border border-purple-700/40 p-2">
          <p className="text-[11px] text-slate-300">Output</p>
          <p className="text-lg font-semibold text-purple-300">{output}</p>
        </div>

        {/* OPERATION RATE */}
        <div className="rounded-lg bg-green-800/40 border border-green-700/40 p-2">
          <p className="text-[11px] text-slate-300">
            {hasRealtime ? "Realtime Operation Rate" : "Operation Rate"}
          </p>
          <p className="text-lg font-semibold text-green-300">
            {operationRateText}%
          </p>
        </div>
      </div>

      {/* AVG HOURLY */}
      {avgHourly !== undefined && (
        <div className="mt-3 rounded-lg bg-slate-800/40 border border-slate-700/40 p-2 text-center">
          <p className="text-[11px] text-slate-300">AVG HOURLY</p>
          <p className="text-lg font-semibold text-slate-200">{avgHourly}</p>
        </div>
      )}

      {/* PROGRESS BAR */}
      <div className="mt-3">
        <div className="flex justify-between mb-1 text-[11px] text-slate-400">
          <span>0</span>
          <span>{usedTarget}</span>
        </div>

        <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
          <div
            className={`h-3 rounded-full transition-all ${
              output >= usedTarget ? "bg-yellow-400" : "bg-green-400"
            }`}
            style={{ width: `${progressWidth}%` }}
          />
        </div>

        {output > usedTarget && (
          <p className="text-xs text-yellow-300 mt-1 text-center font-semibold">
            Exceeded target by {output - usedTarget}
          </p>
        )}
      </div>

      {/* BAGIAN BAWAH — SEKARANG DAILY TARGET */}
      {hasRealtime && (
        <div className="mt-3 rounded-lg bg-indigo-900/40 border border-indigo-700/40 p-2 text-center">
          <p className="text-[11px] text-indigo-300">DAILY TARGET</p>
          <p className="text-lg font-semibold text-indigo-200">
            {target}
          </p>
        </div>
      )}
    </div>
  )
}

export default ShiftTargetCard
