import type React from "react"

interface MachineStatusCardProps {
  status: string | null
  lastButton?: string | null
  lastVibration?: string | null
  lastPing?: string | null
  source?: "button" | "vibration"
}

const MachineStatusCard: React.FC<MachineStatusCardProps> = ({
  status,
  lastButton,
  lastVibration,
  lastPing,
  source = "vibration"
}) => {
  const icon =
    status === "ACTIVE" || status === "RUNNING"
      ? "🟢"
      : status === "NO DATA" || status === "STOPPED"
        ? "🟡"
        : "⛔"

  const color =
    status === "ACTIVE" || status === "RUNNING"
      ? "bg-emerald-900/60 border-emerald-700 text-emerald-200"
      : status === "NO DATA" || status === "STOPPED"
        ? "bg-amber-900/60 border-amber-700 text-amber-200"
        : "bg-red-900/60 border-red-700 text-red-200"

  return (
    <section className={`rounded-2xl border px-5 py-4 flex flex-col gap-1 ${color}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          {source === "button" ? "Button Status" : "Vibration Status"}
        </h2>
        <span className="text-2xl">{icon}</span>
      </div>

      <div className="text-xl font-bold tracking-wide">
        {status ?? "-"}
      </div>

      <div className="text-[11px] opacity-70 space-y-1">
        {source === "button" ? (
          <>
            {lastButton && <div>Last button: {lastButton}</div>}
            {lastPing && <div>Last ping: {lastPing}</div>}
          </>
        ) : (
          <>
            {lastVibration && <div>Last vibration: {lastVibration}</div>}
            {lastPing && <div>Last ping: {lastPing}</div>}
          </>
        )}
      </div>
    </section>
  )
}

export default MachineStatusCard