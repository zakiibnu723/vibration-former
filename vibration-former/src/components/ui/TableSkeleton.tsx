import React from 'react'

type TableSkeletonProps = {
  rows?: number
  cols?: number
  showToolbar?: boolean
}

const colWidths = [
  'w-12',
  'w-24',
  'w-28',
  'w-36',
  'w-20',
  'w-24',
  'w-16',
  'w-20',
  'w-16',
]

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 8,
  cols = 8,
  showToolbar = true,
}) => {
  return (
    <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl overflow-hidden shadow-xl shadow-black/20 animate-fadeIn">
      {showToolbar && (
        <div className="px-4 py-3.5 border-b border-white/[0.07] bg-slate-900/40 flex flex-wrap items-center gap-3">
          <div className="h-9 w-28 rounded-xl bg-slate-800/80 animate-pulse" />
          <div className="h-9 w-36 rounded-xl bg-slate-800/70 animate-pulse" />
          <div className="h-9 w-44 rounded-xl bg-slate-800/70 animate-pulse" />
          <div className="h-9 w-32 rounded-xl bg-slate-800/60 animate-pulse" />
          <div className="ml-auto h-4 w-28 rounded bg-slate-800/60 animate-pulse" />
        </div>
      )}

      <div className="p-4 space-y-3">
        {/* Header Skeleton */}
        <div className="grid gap-4 pb-3 border-b border-white/[0.06]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, cIdx) => (
            <div
              key={`th-${cIdx}`}
              className="h-3.5 rounded bg-slate-800 animate-pulse"
              style={{ width: `${55 + ((cIdx * 17) % 35)}%` }}
            />
          ))}
        </div>

        {/* Row Skeletons */}
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={`tr-${rIdx}`}
            className="grid gap-4 py-2.5 border-b border-white/[0.04] last:border-b-0 items-center"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, cIdx) => {
              const wClass = colWidths[(rIdx + cIdx) % colWidths.length]
              const isPill = cIdx === cols - 1
              return (
                <div
                  key={`td-${rIdx}-${cIdx}`}
                  className={`${
                    isPill ? 'h-5 w-16 rounded-full ml-auto' : `h-3.5 ${wClass} max-w-full rounded`
                  } bg-slate-800/70 animate-pulse`}
                  style={{ animationDelay: `${(rIdx * 45 + cIdx * 20) % 400}ms` }}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default TableSkeleton
