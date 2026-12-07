// src/components/DailyMonitoring/MachineSummaryTable.tsx
import type React from 'react'
import type { MachineSummary } from '@/features/DailyMonitoring/types/DailyMonitoring'

export interface MachineSummaryTableProps {
  rows: MachineSummary[]
  onRowClick: (row: MachineSummary) => void
}

const MachineSummaryTable: React.FC<MachineSummaryTableProps> = ({
  rows,
  onRowClick,
}) => {
  return (
    <section className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/80">
      <header className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
        <h2 className="text-sm font-semibold text-slate-100">
          Machine Output Summary
        </h2>
        <p className="text-xs text-slate-400">
          Click a machine row to view detailed sheet
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-400 border-b border-slate-800">
              <th className="px-4 py-2 text-left">Machine Name</th>
              <th className="px-4 py-2 text-center">Day Target</th>
              <th className="px-4 py-2 text-center">Day Qty Vibration</th>
              <th className="px-4 py-2 text-center">Day Operation Rate</th>
              <th className="px-4 py-2 text-center">Night Target</th>
              <th className="px-4 py-2 text-center">Night Qty Vibration</th>
              <th className="px-4 py-2 text-center">Night Operation Rate</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row.id}
                className={`cursor-pointer transition-colors hover:bg-slate-800/70 ${
                  idx % 2 === 0 ? 'bg-slate-900/40' : 'bg-slate-950/20'
                }`}
                onClick={() => onRowClick(row)}
              >
                <td className="px-4 py-2 align-middle text-left text-slate-100">
                  {row.machineName}
                </td>

                <td className="px-4 py-2 align-middle text-center text-slate-100">
                  {row.dayTarget.toLocaleString()}
                </td>
                <td className="px-4 py-2 align-middle text-center text-slate-100">
                  {row.dayQtyVibration.toLocaleString()}
                </td>
                <td className="px-4 py-2 align-middle text-center text-slate-100">
                  {row.dayRatioOperation.toFixed(1)}%
                </td>

                <td className="px-4 py-2 align-middle text-center text-slate-100">
                  {row.nightTarget.toLocaleString()}
                </td>
                <td className="px-4 py-2 align-middle text-center text-slate-100">
                  {row.nightQtyVibration.toLocaleString()}
                </td>
                <td className="px-4 py-2 align-middle text-center text-slate-100">
                  {row.nightRatioOperation.toFixed(1)}%
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-6 text-center text-slate-500 text-sm"
                >
                  No data available for selected filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default MachineSummaryTable
