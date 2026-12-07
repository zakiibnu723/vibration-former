import React, { useState, useRef, useCallback, useMemo, useEffect,} from 'react'
import Select from 'react-select'
import { CheckSquare, FileIcon, Loader2, Square } from 'lucide-react'
import { useVirtualizer } from '@tanstack/react-virtual'
import TableSkeleton from '@/components/ui/TableSkeleton'

import type { CompareRow } from '@/features/FormerOutput/Compare/types/Compare'
import { exportCompareExcel } from '@/features/FormerOutput/Compare/api/Compare'

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  rows: CompareRow[]
  loading: boolean
  selectedDate: string
  office: string
  filters: { machine?: string[]; line?: string[] }
  setFilters: React.Dispatch<React.SetStateAction<any>>
}

// ─── Constants ────────────────────────────────────────────────────────────────
const ROW_HEIGHT = 40
const OM_HEADER_CLS = 'bg-sky-200 text-slate-800'
const OC_HEADER_CLS = 'bg-emerald-200 text-slate-800'

// Jarak akumulasi untuk kolom yang di-freeze
const CHECKBOX_WIDTH = 'w-[40px] min-w-[40px] max-w-[40px]'
const MASTER_WIDTH = 'w-[160px] min-w-[160px] max-w-[160px]'
const CELL_STANDARD_WIDTH = 'w-[120px] min-w-[120px] max-w-[120px]'

// ─── react-select styles ──────────────────────────────────────────────────────
const selectStyles = {
  control: (b: any) => ({ ...b, backgroundColor: '#1e293b', borderColor: '#334155', minHeight: '32px', boxShadow: 'none' }),
  menu: (b: any) => ({ ...b, backgroundColor: '#0f172a', zIndex: 9999 }),
  option: (b: any, s: any) => ({ ...b, backgroundColor: s.isFocused ? '#1e293b' : '#0f172a', color: 'white' }),
  multiValue: (b: any) => ({ ...b, backgroundColor: '#334155' }),
  multiValueLabel: (b: any) => ({ ...b, color: 'white' }),
  multiValueRemove: (b: any) => ({ ...b, color: '#cbd5e1', ':hover': { backgroundColor: '#475569', color: 'white' } }),
  input: (b: any) => ({ ...b, color: 'white' }),
  placeholder: (b: any) => ({ ...b, color: '#94a3b8' }),
  singleValue: (b: any) => ({ ...b, color: 'white' }),
}

// ─── Helper DiffCell dengan Penguncian Lebar ──────────────────────────────────
function DiffCell({
  omVal,
  ocVal,
  isOm,
  className = '',
}: {
  omVal: any;
  ocVal: any;
  isOm: boolean;
  className?: string;
}) {
  const cleanOm = omVal === null || omVal === undefined ? '' : String(omVal).trim();
  const cleanOc = ocVal === null || ocVal === undefined ? '' : String(ocVal).trim();
  const isDifferent = cleanOm !== cleanOc;

  const diffClass = isDifferent
    ? 'bg-amber-500/20 text-amber-400 border-amber-600/40 font-medium'
    : 'text-slate-300 border-slate-800/50';

  const finalDisplay = isOm ? (omVal ?? '-') : (ocVal ?? '-');

  return (
    <td 
      className={`px-3 py-1.5 border text-xs text-center transition-all duration-150 overflow-hidden truncate ${CELL_STANDARD_WIDTH} ${diffClass} ${className}`}
      title={isDifferent ? `Beda! CB: "${cleanOc || '-'}" vs Manual: "${cleanOm || '-'}"` : String(finalDisplay)}
    >
      <span className="block w-full truncate">
        {finalDisplay}
      </span>
    </td>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

const CompareTable = ({ rows, loading, selectedDate, office, filters, setFilters }: Props) => {

  // ── Filter & Search ────────────────────────────────────────────────────────
  const [globalSearch, setGlobalSearch] = useState('')

  const searchedRows = useMemo(() => {
    let result = rows
    if (filters.machine?.length)
      result = result.filter(r => filters.machine!.includes(r.OM_NOMACHINE ?? r.OC_LineMachineName ?? ''))
    if (filters.line?.length)
      result = result.filter(r => filters.line!.includes(r.OM_ASSEMBLY_LINE ?? r.OC_Col_LineAssembly ?? ''))
    if (globalSearch) {
      const q = globalSearch.toLowerCase()
      result = result.filter(r =>
        [r.MachineMasterName, r.OM_NOMACHINE, r.OC_LineMachineName,
          r.OM_Col_Style, r.OC_Col_Style, r.OM_OPR_NAME, r.OC_OPR_NAME,
          r.OM_EMPL_NMBR, r.OC_EMPL_NMBR, r.OM_Part, r.OC_Part,
          r.OM_PO_NUMBER, r.OC_PO_NO]
          .some(v => String(v ?? '').toLowerCase().includes(q))
      )
    }
    return result
  }, [rows, filters, globalSearch])

  // ── Select options ─────────────────────────────────────────────────────────
  const machineOptions = useMemo(() => {
    const machines = new Set<string>()
    rows.forEach(r => {
      if (r.OM_NOMACHINE) machines.add(r.OM_NOMACHINE)
      if (r.OC_LineMachineName) machines.add(r.OC_LineMachineName)
    })
    return Array.from(machines).map(m => ({ value: m, label: m }))
  }, [rows])

  const lineOptions = useMemo(() => {
    const lines = new Set<string>()
    rows.forEach(r => {
      if (r.OM_ASSEMBLY_LINE) lines.add(r.OM_ASSEMBLY_LINE)
      if (r.OC_Col_LineAssembly) lines.add(r.OC_Col_LineAssembly)
    })
    return Array.from(lines).map(l => ({ value: l, label: l }))
  }, [rows])

  // ── Multi-select checkbox ──────────────────────────────────────────────────
  const [selectedRowKeys, setSelectedRowKeys] = useState<Set<number>>(new Set())

  const toggleRowSelect = useCallback((key: number, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedRowKeys(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }, [])

  const toggleSelectAll = useCallback(() => {
    setSelectedRowKeys(prev =>
      prev.size === searchedRows.length
        ? new Set()
        : new Set(searchedRows.map((_, i) => i))
    )
  }, [searchedRows])

  // ── Export ─────────────────────────────────────────────────────────────────
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = useCallback(async () => {
    setIsExporting(true)
    try {
      await exportCompareExcel(searchedRows, `Compare_${office}_${selectedDate}`)
    } catch { alert('Error: Gagal export Excel.') }
    finally { setIsExporting(false) }
  }, [searchedRows, office, selectedDate])

  // ── Virtual Scrolling & Double Scrollbar Sync ──────────────────────────────
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const topScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const topScroll = topScrollRef.current;
    const bottomScroll = scrollContainerRef.current;
    if (!topScroll || !bottomScroll) return;

    let isSyncingTop = false;
    let isSyncingBottom = false;

    const handleTopScroll = () => {
      if (isSyncingBottom) { isSyncingBottom = false; return; }
      isSyncingTop = true;
      bottomScroll.scrollLeft = topScroll.scrollLeft;
    };

    const handleBottomScroll = () => {
      if (isSyncingTop) { isSyncingTop = false; return; }
      isSyncingBottom = true;
      topScroll.scrollLeft = bottomScroll.scrollLeft;
    };

    topScroll.addEventListener('scroll', handleTopScroll);
    bottomScroll.addEventListener('scroll', handleBottomScroll);

    return () => {
      topScroll.removeEventListener('scroll', handleTopScroll);
      bottomScroll.removeEventListener('scroll', handleBottomScroll);
    };
  }, [searchedRows]);

  const virtualizer = useVirtualizer({
    count: searchedRows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  })

  const virtualItems = virtualizer.getVirtualItems()

  // Total estimasi panjang tabel: Checkbox(40) + Master(160) + 26 kolom data * 120px = 3320px
  const TOTAL_TABLE_WIDTH = 'w-[3320px]'

  if (loading) {
    return <TableSkeleton rows={10} cols={8} showToolbar />
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      {/* ── TOOLBAR ──────────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-slate-800 flex gap-3 items-center flex-wrap">
        <button
          onClick={handleExport}
          disabled={isExporting || searchedRows.length === 0}
          className="flex items-center gap-2 bg-lime-600 hover:bg-lime-800 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
        >
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileIcon className="w-4 h-4" />}
          Export
        </button>

        <div className="flex items-center gap-4 text-xs ml-2">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-emerald-300" />
            <span className="text-slate-400">Output CB</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-sky-300" />
            <span className="text-slate-400">Output Manual</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500/40" />
            <span className="text-slate-400 font-medium text-amber-400">Beda Data (Ada Selisih)</span>
          </div>
        </div>

        {selectedRowKeys.size > 0 && (
          <span className="ml-auto text-xs text-amber-400 font-medium bg-amber-900/30 border border-amber-700/50 px-2.5 py-1 rounded-full">
            {selectedRowKeys.size} baris dipilih
          </span>
        )}
      </div>

      {/* ── FILTER BAR ───────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-slate-800 flex gap-3 items-center flex-wrap">
        <div className="relative">
          <input
            type="text"
            placeholder="Search (mesin, operator, style, PO...)"
            value={globalSearch}
            onChange={e => setGlobalSearch(e.target.value)}
            className="bg-slate-800 border border-slate-700 hover:border-white focus:border-white rounded px-3 py-1.5 text-sm text-white w-64 focus:outline-none placeholder-slate-500"
          />
          {globalSearch && (
            <button onClick={() => setGlobalSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs">✕</button>
          )}
        </div>

        <div className="min-w-[220px]">
          <Select styles={selectStyles} isMulti isClearable placeholder="Filter Machine..."
            options={machineOptions}
            value={machineOptions.filter(o => filters.machine?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, machine: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>
        <div className="min-w-[220px]">
          <Select styles={selectStyles} isMulti isClearable placeholder="Filter Line..."
            options={lineOptions}
            value={lineOptions.filter(o => filters.line?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, line: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>
        <span className="ml-auto text-xs text-slate-400">{searchedRows.length} baris</span>
      </div>

      {/* ── TOP SCROLLBAR (SINKRON DUA ARAH) ─────────────────────────────────── */}
      {searchedRows.length > 0 && (
        <div 
          ref={topScrollRef} 
          className="overflow-x-auto overflow-y-hidden border-b border-slate-800 bg-slate-900/90 sticky top-0 z-[60]"
          style={{ height: '10px' }} 
        >
          <div className={`h-[1px] ${TOTAL_TABLE_WIDTH}`} />
        </div>
      )}

      {/* ── TABLE CONTAINER ──────────────────────────────────────────────────── */}
      <div ref={scrollContainerRef} className="max-h-[calc(100vh-280px)] overflow-auto select-none">
        <table className={`text-xs whitespace-nowrap border-separate border-spacing-0 table-fixed ${TOTAL_TABLE_WIDTH}`}>
          {searchedRows.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={28} className="py-12 text-center text-slate-500 font-medium bg-slate-900/20">
                  📭 Tidak ada data perbandingan. Silahkan klik tombol "Lookup" terlebih dahulu.
                </td>
              </tr>
            </tbody>
          ) : (
            <>
              <thead className="sticky top-0 z-[50] text-center select-none">
                {/* ── BARIS HEADER 1: GROUP HEADER ── */}
                <tr className="bg-slate-900 text-slate-200 font-bold uppercase tracking-wider">
                  {/* Freeze Checkbox */}
                  <th rowSpan={2} onClick={toggleSelectAll} 
                    className={`sticky left-0 top-0 z-[55] px-2 py-3 border-b border-r border-slate-700 bg-slate-800 cursor-pointer text-slate-300 hover:bg-slate-700 transition-colors ${CHECKBOX_WIDTH}`}
                  >
                    {selectedRowKeys.size > 0 && selectedRowKeys.size === searchedRows.length
                      ? <CheckSquare className="w-4 h-4 inline text-sky-400" />
                      : <Square className="w-4 h-4 inline" />
                    }
                  </th>
                  
                  {/* Freeze Machine Master */}
                  <th rowSpan={2} 
                    className={`sticky left-[40px] top-0 z-[55] px-4 py-3 border-b border-r border-slate-700 bg-slate-800 text-slate-200 shadow-[4px_0_6px_-2px_rgba(0,0,0,0.5)] ${MASTER_WIDTH}`}
                  >
                    MACHINE MASTER
                  </th>

                  {/* GRUP UTAMA OC (13 Kolom * 120px = 1560px) */}
                  <th colSpan={13} className="px-4 py-2 border-b border-r border-slate-700 bg-emerald-950 text-emerald-300 border-l-4 border-l-emerald-600 font-bold">
                    📊 Data From CB
                  </th>

                  {/* GRUP UTAMA OM (13 Kolom * 120px = 1560px) */}
                  <th colSpan={13} className="px-4 py-2 border-b border-r border-slate-700 bg-sky-950 text-sky-300 border-l-4 border-l-sky-600 font-bold">
                    📝 Data From MANUAL
                  </th>
                </tr>

                {/* ── BARIS HEADER 2: NAMA SUB-KOLOM ── */}
                <tr className="bg-slate-800 text-[11px] font-semibold text-slate-300">
                  {/* sub-kolom OC */}
                  {[
                    'WORK SHIFT', 'MACHINE', 'NIK', 'OPERATOR', 'STYLE', 'PART', 'FILE NO', 
                    'PO NUMBER', 'OUTPUT', 'ACTUAL WORKING', 'TIME SMV', 'PRODUCTIVITY', 'ASSEMBLY LINE'
                  ].map((colName, index) => (
                    <th key={`oc-h-${colName}`} 
                      className={`px-3 py-2 border-b border-r border-slate-700 overflow-hidden truncate ${CELL_STANDARD_WIDTH} ${OC_HEADER_CLS} ${index === 0 ? 'border-l-4 border-l-emerald-600' : ''}`}
                    >
                      {colName}
                    </th>
                  ))}

                  {/* sub-kolom OM */}
                  {[
                    'WORK SHIFT', 'MACHINE', 'NIK', 'OPERATOR', 'STYLE', 'PART', 'FILE NO', 
                    'PO NUMBER', 'OUTPUT', 'ACTUAL WORKING', 'TIME SMV', 'PRODUCTIVITY', 'ASSEMBLY LINE'
                  ].map((colName, index) => (
                    <th key={`om-h-${colName}`} 
                      className={`px-3 py-2 border-b border-r border-slate-700 overflow-hidden truncate ${CELL_STANDARD_WIDTH} ${OM_HEADER_CLS} ${index === 0 ? 'border-l-4 border-l-sky-600' : ''}`}
                    >
                      {colName}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {virtualItems.length > 0 && virtualItems[0].start > 0 && (
                  <tr><td colSpan={28} style={{ height: virtualItems[0].start }} /></tr>
                )}

                {virtualItems.map(virtualRow => {
                  const r = searchedRows[virtualRow.index];
                  const rowKey = virtualRow.index;
                  const isSelected = selectedRowKeys.has(rowKey);
                  const prevRow = virtualRow.index > 0 ? searchedRows[virtualRow.index - 1] : null;
                  const isMachineBreak = prevRow && prevRow.JOIN_LINE !== r.JOIN_LINE;
                  const omOnly = r.OM_NOMACHINE && !r.OC_LineMachineName;
                  const ocOnly = !r.OM_NOMACHINE && r.OC_LineMachineName;
                  
                  const rawOmProductivity = r.OM_NEWPRODUCTIVITY ? ((r.OM_NEWPRODUCTIVITY / (r.OM_ActualWorking || 1)) * 100) : 0;
                  const rawOcProductivity = r.OC_PRODUCTIVITY ?? 0;

                  const fmt = (v: any) => {
                    if (v === null || v === undefined || v === 0) return '-'
                    return typeof v === 'number' ? (v).toFixed(2) + '%' : v
                  }

                  // Dinamis background row untuk mempermudah pembedaan baris data
                  let rowBg = 'bg-slate-900';
                  if (isSelected) rowBg = 'bg-sky-950/50';
                  else if (omOnly) rowBg = 'bg-sky-500/5';
                  else if (ocOnly) rowBg = 'bg-emerald-500/5';
                  else if (virtualRow.index % 2 === 1) rowBg = 'bg-slate-900/40';

                  const borderRowClass = isMachineBreak ? 'border-t-4 border-t-slate-600' : 'border-t border-slate-800/60';

                  return (
                    <tr
                      key={rowKey}
                      data-index={virtualRow.index}
                      ref={virtualizer.measureElement}
                      className={`transition-colors duration-150 cursor-pointer hover:bg-slate-800/60 group ${rowBg} ${borderRowClass}`}
                    >
                      {/* FREEZE COLUMN 1: Checkbox */}
                      <td 
                        className={`sticky left-0 z-10 px-2 py-1.5 text-center border-b border-r border-slate-800 bg-[#050b1c] ${CHECKBOX_WIDTH}`} 
                        onClick={e => toggleRowSelect(rowKey, e)}
                      >
                        {isSelected
                          ? <CheckSquare className="w-3.5 h-3.5 inline text-sky-400" />
                          : <Square className="w-3.5 h-3.5 inline text-slate-600 group-hover:text-slate-400" />}
                      </td>

                      {/* FREEZE COLUMN 2: Machine Master */}
                      <td className={`sticky left-[40px] z-10 px-3 py-1.5 border-b border-r border-slate-800 text-slate-200 font-semibold bg-[#050b1c] shadow-[4px_0_6px_-2px_rgba(0,0,0,0.5)] overflow-hidden truncate ${MASTER_WIDTH}`} title={r.MachineMasterName ?? '-'}>
                        <span className="block w-full truncate">{r.MachineMasterName ?? '-'}</span>
                      </td>

                      {/* ── DATA OC (KIRI) ── */}
                      <DiffCell omVal={r.OM_WorkShift} ocVal={r.OC_WorkShift} isOm={false} className="border-l-4 border-l-emerald-600/60" />
                      <DiffCell omVal={r.OM_NOMACHINE} ocVal={r.OC_LineMachineName} isOm={false} />
                      <DiffCell omVal={r.OM_EMPL_NMBR} ocVal={r.OC_EMPL_NMBR} isOm={false} />
                      <DiffCell omVal={r.OM_OPR_NAME} ocVal={r.OC_OPR_NAME} isOm={false} />
                      <DiffCell omVal={r.OM_Col_Style} ocVal={r.OC_Col_Style} isOm={false} />
                      <DiffCell omVal={r.OM_Part} ocVal={r.OC_Part} isOm={false} />
                      <DiffCell omVal={r.OM_Col_FileNo} ocVal={r.OC_Col_FileNo} isOm={false} />
                      <DiffCell omVal={r.OM_PO_NUMBER} ocVal={r.OC_PO_NO} isOm={false} />
                      <DiffCell omVal={r.OM_TotalOutputSew} ocVal={r.OC_Col_Output} isOm={false} />
                      <DiffCell omVal={r.OM_ActualWorking} ocVal={r.OC_ActualWorking} isOm={false} />
                      <DiffCell omVal={r.OM_Col_TimeSMV} ocVal={r.OC_Col_TimeSMV} isOm={false} />
                      <DiffCell omVal={fmt(rawOmProductivity)} ocVal={fmt(rawOcProductivity)} isOm={false} />
                      <DiffCell omVal={r.OM_ASSEMBLY_LINE} ocVal={r.OC_Col_LineAssemblyeName} isOm={false} />

                      {/* ── DATA OM (KANAN) ── */}
                      <DiffCell omVal={r.OM_WorkShift} ocVal={r.OC_WorkShift} isOm={true} className="border-l-4 border-l-sky-600/60" />
                      <DiffCell omVal={r.OM_NOMACHINE} ocVal={r.OC_LineMachineName} isOm={true} />
                      <DiffCell omVal={r.OM_EMPL_NMBR} ocVal={r.OC_EMPL_NMBR} isOm={true} />
                      <DiffCell omVal={r.OM_OPR_NAME} ocVal={r.OC_OPR_NAME} isOm={true} />
                      <DiffCell omVal={r.OM_Col_Style} ocVal={r.OC_Col_Style} isOm={true} />
                      <DiffCell omVal={r.OM_Part} ocVal={r.OC_Part} isOm={true} />
                      <DiffCell omVal={r.OM_Col_FileNo} ocVal={r.OC_Col_FileNo} isOm={true} />
                      <DiffCell omVal={r.OM_PO_NUMBER} ocVal={r.OC_PO_NO} isOm={true} />
                      <DiffCell omVal={r.OM_TotalOutputSew} ocVal={r.OC_Col_Output} isOm={true} />
                      <DiffCell omVal={r.OM_ActualWorking} ocVal={r.OC_ActualWorking} isOm={true} />
                      <DiffCell omVal={r.OM_Col_TimeSMV} ocVal={r.OC_Col_TimeSMV} isOm={true} />
                      <DiffCell omVal={fmt(rawOmProductivity)} ocVal={fmt(rawOcProductivity)} isOm={true} />
                      <DiffCell omVal={r.OM_ASSEMBLY_LINE} ocVal={r.OC_Col_LineAssemblyeName} isOm={true} />
                    </tr>
                  );
                })}

                {virtualItems.length > 0 && (() => {
                  const last = virtualItems[virtualItems.length - 1];
                  const pad = virtualizer.getTotalSize() - last.end;
                  return pad > 0 ? <tr><td colSpan={28} style={{ height: pad }} /></tr> : null;
                })()}
              </tbody>
            </>
          )}
        </table>
      </div>
    </div>
  )
}

export default CompareTable
