// src/components/DailyMonitoring/TotalBar.tsx
import type React from 'react'

interface TotalBarProps {
  total: number
}

const TotalBar: React.FC<TotalBarProps> = ({ total }) => {
  return (
    <section className="rounded-2xl border border-emerald-800 bg-emerald-900/80 px-5 py-4 flex items-center justify-between">
      <div className="text-sm font-semibold text-emerald-100 flex items-center gap-2">
        <span>📊 Total Output</span>
      </div>
      <div className="text-3xl font-bold text-emerald-50">{total}</div>
    </section>
  )
}

export default TotalBar
