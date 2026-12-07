import { Fragment, useState } from 'react'
import { ChevronDown, Loader2 } from 'lucide-react'

import type { QCCompareDetailRow, QCCompareRow } from '@/features/QCcompare/types/QCcompare'
import { getQCCompareDetail } from '@/features/QCcompare/api/QCcompare'

type Props = {
  rows: QCCompareRow[]
  loading: boolean
  filterValues: {
    workDate: string
    factory: string
  }
}

const getStatusClass = (status: QCCompareRow['STATUS']) => {
  if (status === 'BALANCED') return 'bg-emerald-500/20 text-emerald-300'
  if (status === 'OK') return 'bg-green-500/20 text-green-300'
  return 'bg-red-500/25 text-red-300'
}

const formatNumber = (value: number | null | undefined) => {
  return Number(value ?? 0).toLocaleString('en-US')
}

// const formatDecimal = (value: number | null | undefined) => {
//   return Number(value ?? 0).toFixed(2)
// }

const formatDays = (value: number | null | undefined) => {
  const val = Number(value ?? 0)

  const formatted = val.toLocaleString('id-ID', {
    minimumFractionDigits: val % 1 !== 0 ? 1 : 0,
    maximumFractionDigits: 2,
  })

  return `${formatted} days`
}

const getStockForClass = (value: number | null | undefined) => {
  const val = Number(value ?? 0)

  if (val <= 0.5) return 'text-red-400 font-semibold'
  if (val > 0.5 && val < 1) return 'text-amber-400 font-semibold'
  return 'text-slate-200'
}

// const getDatabyClass = (databy: QCCompareDetailRow['DATABY']) => {
//   return databy === 'MANUAL'
//     ? 'bg-sky-500/20 text-sky-300'
//     : 'bg-violet-500/20 text-violet-300'
// }

const QCCompareTable = ({ rows, loading, filterValues }: Props) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const [detailData, setDetailData] = useState<Record<string, QCCompareDetailRow[]>>({})
  const [detailLoading, setDetailLoading] = useState<Record<string, boolean>>({})

  const handleToggleDetail = async (rowKey: string, line: string, style: string) => {
    // klik lagi pada row yang sama -> tutup
    if (expandedKey === rowKey) {
      setExpandedKey(null)
      return
    }

    setExpandedKey(rowKey)

    // sudah pernah di-fetch sebelumnya -> pakai cache, tidak perlu fetch ulang
    if (detailData[rowKey]) return

    setDetailLoading((prev) => ({ ...prev, [rowKey]: true }))
    try {
      const factory = filterValues.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : filterValues.factory
      const response = await getQCCompareDetail(
        factory,
        filterValues.factory,
        filterValues.workDate,
        line,
        style
      )
      setDetailData((prev) => ({ ...prev, [rowKey]: response.data || [] }))
    } catch (err) {
      console.error(err)
      setDetailData((prev) => ({ ...prev, [rowKey]: [] }))
    } finally {
      setDetailLoading((prev) => ({ ...prev, [rowKey]: false }))
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="max-h-[calc(100vh-260px)] overflow-auto">
        <table className="w-full text-sm table-fixed">
          <colgroup>
            <col style={{ width: 60 }} />   {/* # */}
            <col style={{ width: 100 }} />  {/* LINE */}
            <col style={{ width: 120 }} />  {/* STYLE */}
            <col style={{ width: 180 }} />  {/* TODAY FORMER INCOMING FROM CUTTING */}
            <col style={{ width: 160 }} />  {/* CB FORMER OUTPUT TODAY */}
            <col style={{ width: 180 }} />  {/* FORMER OUTPUT MANUAL TODAY */}
            <col style={{ width: 160 }} />  {/* LINE STOCK FROM FORMER */}
            <col style={{ width: 140 }} />  {/* LINE QC PASS */}
            <col style={{ width: 100 }} />  {/* DIFF */}
            <col style={{ width: 120 }} />  {/* STATUS */}
            <col style={{ width: 110 }} />  {/* STOCK DAYS */}
          </colgroup>
          <thead className="sticky top-0 bg-slate-800 text-slate-200">
            <tr>
              <th className='px-3 py-2'>#</th>
              <th className="px-3 py-2">LINE</th>
              <th className="px-3 py-2">STYLE</th>
              <th className="px-3 py-2">TODAY FORMER INCOMING FROM CUTTING</th>
              <th className="px-3 py-2">CB FORMER OUTPUT TODAY / Set</th>
              <th className="px-3 py-2">FORMER OUTPUT MANUAL TODAY / Set</th>
              <th className="px-3 py-2">LINE STOCK FROM FORMER</th>
              <th className="px-3 py-2">LINE QC PASS</th>
              <th className="px-3 py-2">DIFF</th>
              <th className="px-3 py-2">STATUS</th>
              <th className="px-3 py-2">STOCK DAYS</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan={11} className="text-center py-6 text-slate-400">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={11} className="text-center py-6 text-slate-400">
                  No data found
                </td>
              </tr>
            )}

            {!loading &&
              rows.map((r, i) => {
                const rowKey = `${i}-${r.LINE}-${r.Col_Style}`
                const isExpanded = expandedKey === rowKey
                const details = detailData[rowKey] ?? []
                const isDetailLoading = !!detailLoading[rowKey]

                return (
                  <Fragment key={rowKey}>
                    <tr className="border-t border-slate-800 hover:bg-slate-800/40">
                      <td className="px-3 py-2 text-center">
                        <button
                          onClick={() => handleToggleDetail(rowKey, r.LINE, r.Col_Style)}
                          className={`inline-flex items-center gap-0.5 p-1 transition-colors ${
                            isExpanded ? 'text-sky-400 hover:text-sky-200' : 'text-yellow-400 hover:text-yellow-200'
                          }`}
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2 text-center">{r.LINE}</td>
                      <td className="px-3 py-2 text-center">{r.Col_Style}</td>

                      <td className="px-3 py-2 text-center">
                        {formatNumber(r.Tot_Incoming)}
                      </td>

                      <td className="px-3 py-2 text-center">
                        <span className='text-sm text-white'>{formatNumber(r.Former_Output)}</span> / 
                        <span className='text-sm text-cyan-400'> {formatNumber(r.COutputMIN)}</span>
                      </td>

                      <td className="px-3 py-2 text-center">
                        <span className='text-sm text-white'>{formatNumber(r.Former_Output_Manual)}</span> / 
                        <span className='text-sm text-cyan-400'> {formatNumber(r.MOutputMIN)}</span>
                      </td>

                      <td className="px-3 py-2 text-center">
                        {formatNumber(r.StockResult)}
                      </td>

                      <td className="px-3 py-2 text-center">
                        {formatNumber(r.Total_QC_Pass)}
                      </td>

                      <td className="px-3 py-2 text-center">
                        {formatNumber(r.HASIL)}
                      </td>

                      <td className="px-3 py-2 text-center">
                        <span
                          className={`px-2 py-1 rounded text-xs font-semibold ${getStatusClass(
                            r.STATUS
                          )}`}
                        >
                          {r.STATUS}
                        </span>
                      </td>

                      <td className={`px-3 py-2 text-center ${getStockForClass(r.StockFor)}`}>
                        {formatDays(r.StockFor)}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="border-t border-slate-800 bg-slate-950/60">
                        <td colSpan={11} className="p-0">
                          {isDetailLoading && (
                            <div className="flex items-center justify-center gap-2 text-slate-400 py-4">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Loading detail...
                            </div>
                          )}

                          {!isDetailLoading && details.length === 0 && (
                            <div className="text-center text-slate-500 py-4">
                              Tidak ada data detail untuk line/style ini
                            </div>
                          )}

                          {!isDetailLoading && details.length > 0 && (
                            <div className="overflow-auto "> {/*max-h-[196px] -- untuk mengatur tinggi detail agar tidak terlalu bawah*/} 
                              <table className="w-full text-xs table-fixed">
                                <colgroup>
                                  <col style={{ width: 60 + 100 + 120 }} /> {/* PART (gabungan # + LINE + STYLE) */}
                                  <col style={{ width: 180 }} /> {/* TODAY FORMER INCOMING FROM CUTTING -> "-" */}
                                  <col style={{ width: 160 }} /> {/* CB FORMER OUTPUT TODAY -> C_OUTPUTCB */}
                                  <col style={{ width: 180 }} /> {/* FORMER OUTPUT MANUAL TODAY -> M_OUTPUTMANUAL */}
                                  <col style={{ width: 160 }} /> {/* LINE STOCK FROM FORMER -> "-" */}
                                  <col style={{ width: 140 }} /> {/* LINE QC PASS -> "-" */}
                                  <col style={{ width: 100 }} /> {/* DIFF -> "-" */}
                                  <col style={{ width: 120 }} /> {/* STATUS -> "-" */}
                                  <col style={{ width: 110 }} /> {/* STOCK DAYS -> "-" */}
                                </colgroup>
                                <thead className="sticky top-0 z-10 bg-sky-800 text-slate-200">
                                  <tr className="h-8">
                                    <th className="px-3 py-1.5 text-center">PART</th>
                                    <th className="px-3 py-1.5 text-center">TODAY FORMER INCOMING FROM CUTTING</th>
                                    <th className="px-3 py-1.5 text-center">CB FORMER OUTPUT TODAY</th>
                                    <th className="px-3 py-1.5 text-center">FORMER OUTPUT MANUAL TODAY</th>
                                    <th className="px-3 py-1.5 text-center">LINE STOCK FROM FORMER</th>
                                    <th className="px-3 py-1.5 text-center">LINE QC PASS</th>
                                    <th className="px-3 py-1.5 text-center">DIFF</th>
                                    <th className="px-3 py-1.5 text-center">STATUS</th>
                                    <th className="px-3 py-1.5 text-center">STOCK DAYS</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {details.map((d, di) => (
                                    <tr key={di} className="h-8 border-t border-slate-800">
                                      <td className="px-3 py-1.5 text-center truncate" title={String(d.Part ?? '')}>
                                        {d.Part}
                                      </td>
                                      <td className="px-3 py-1.5 text-center">{formatNumber(r.Tot_Incoming)}</td>
                                      <td className={`px-3 py-1.5 text-center ${formatNumber(r.COutputMIN) === formatNumber(d.C_OUTPUTCB) && formatNumber(d.C_OUTPUTCB) !== '0' ? 'text-cyan-400 font-bold' : ''}`}>
                                        {formatNumber(d.C_OUTPUTCB)}
                                      </td>
                                      <td className={`px-3 py-1.5 text-center ${formatNumber(r.MOutputMIN) === formatNumber(d.M_OUTPUTMANUAL) && formatNumber(d.M_OUTPUTMANUAL) !== '0' ? 'text-cyan-400 font-bold' : ''}`}>
                                        {formatNumber(d.M_OUTPUTMANUAL)}
                                      </td>
                                      <td className="px-3 py-1.5 text-center">-</td>
                                      <td className="px-3 py-1.5 text-center">-</td>
                                      <td className="px-3 py-1.5 text-center">-</td>
                                      <td className="px-3 py-1.5 text-center">-</td>
                                      <td className="px-3 py-1.5 text-center">-</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default QCCompareTable