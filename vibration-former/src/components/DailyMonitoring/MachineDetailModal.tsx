// src/components/DailyMonitoring/MachineDetailModal.tsx
import type React from 'react'
import { X } from 'lucide-react'
import type { OperatorInfo } from '@/features/DailyMonitoring/types/DailyMonitoring'

interface MachineDetailModalProps {
  isOpen: boolean
  machineName: string | null
  operators: OperatorInfo[]
  onClose: () => void
}

const MachineDetailModal: React.FC<MachineDetailModalProps> = ({
  isOpen,
  machineName,
  operators,
  onClose,
}) => {
  if (!isOpen || !machineName) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-slate-950 border border-slate-700 shadow-xl shadow-slate-950/60 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900/80">
          <div>
            <p className="text-xs uppercase tracking-wide text-sky-400">
              Machine Detail
            </p>
            <h2 className="text-sm font-semibold text-slate-50">
              {machineName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-slate-800/80 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 max-h-[420px] overflow-y-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-400 border-b border-slate-800">
                <th className="px-3 py-2 text-left">NIK</th>
                <th className="px-3 py-2 text-left">Operator Name</th>
                <th className="px-3 py-2 text-center">Shift</th>
              </tr>
            </thead>
            <tbody>
              {operators.map((op, idx) => (
                <tr
                  key={op.id}
                  className={`${
                    idx % 2 === 0 ? 'bg-slate-950/30' : 'bg-slate-900/40'
                  }`}
                >
                  <td className="px-3 py-2 text-slate-100 whitespace-nowrap">
                    {op.nik}
                  </td>
                  <td className="px-3 py-2 text-slate-100">{op.name}</td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        op.shift === 'SIANG'
                          ? 'bg-amber-500/10 text-amber-300'
                          : 'bg-indigo-500/10 text-indigo-300'
                      }`}
                    >
                      {op.shift === 'SIANG' ? 'Shift Siang' : 'Shift Malam'}
                    </span>
                  </td>
                </tr>
              ))}

              {operators.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="px-3 py-6 text-center text-slate-500 text-sm"
                  >
                    No operators found for this machine.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-900/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-sm rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default MachineDetailModal
