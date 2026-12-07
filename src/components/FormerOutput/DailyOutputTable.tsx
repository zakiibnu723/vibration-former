import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import Select from 'react-select'
import { CheckSquare, ChevronDown, ChevronsUpDown, ChevronUp, FileIcon, Loader2, PenBoxIcon, RotateCcw, Square, StarsIcon, ViewIcon, X, } from 'lucide-react'
import { useVirtualizer } from '@tanstack/react-virtual'
import TableSkeleton from '@/components/ui/TableSkeleton'

import type { DailyOutputRow } from '@/features/FormerOutput/DailyOutput/types/DailyOutput'
import { 
  updateDailyOutput,
  checkWebAccess, 
  removeDailyOutputRow,
  getProdViewData,
  getProdViewSummary,
  generateDailyReport,
  generateProdData,
  exportDailyOutputToXLSX,
  exportProdExcel,
} from '@/features/FormerOutput/DailyOutput/api/DailyOutput'

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  rows: DailyOutputRow[]
  setRows: React.Dispatch<React.SetStateAction<DailyOutputRow[]>>
  loading: boolean
  selectedDate: string
  office: string
  filters: { machine?: string[]; line?: string[]; part?: string[]; sewing?: string[] }
  setFilters: React.Dispatch<React.SetStateAction<any>>
  onRefresh: () => void
}

type TabType = 'DATA' | 'SUMMARY'

// ─── Constants ────────────────────────────────────────────────────────────────

const ROW_HEIGHT = 40

const getSewingOptions = (office: string): string[] =>
  (office === 'YONGJIN 3' || office === 'YONGJIN 3-1')
    ? ['SEWING 1', 'SEWING 2']
    : ['TEAM A', 'TEAM B']

const SHIFT_OPTIONS        = ['SIANG', 'MALAM']
const LENGTH_OPTIONS = ['> 25', '< 25', 'Manual']

// Derive YYYYMM period dari tanggal (mis. "2026-07-03" → "202607")
const toPeriod = (dateStr: string): string => dateStr.replace(/-/g, '').slice(0, 6)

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

// ─── Inline Editable Cell Components ─────────────────────────────────────────

const EditableSelect = React.memo(({ value, options, saving, disabled, onChange }: {
  value: string; options: string[]; saving: boolean; disabled: boolean
  onChange: (val: string) => void
}) => (
  <div className="relative flex items-center" onClick={e => e.stopPropagation()}>
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled} 
      className="w-full bg-orange-200 text-slate-800 text-xs px-2 py-2 focus:outline-none focus:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed appearance-none cursor-pointer pr-5"
    >
      {!value && <option value="">—</option>}
      {value && !options.includes(value) && <option value={value}>{value}</option>}
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
    {saving
      ? <Loader2 className="w-3 h-3 animate-spin text-slate-700 absolute right-1 pointer-events-none" />
      : <span className="absolute right-1 text-slate-600 pointer-events-none text-[10px]">▼</span>
    }
  </div>
))

const EditableNumber = React.memo(({ value, saving, disabled, onBlur }: {
  value: number | undefined; saving: boolean; disabled: boolean
  onBlur: (val: string) => void
}) => (
  <div className="relative" onClick={e => e.stopPropagation()}>
    <input
      key={value}
      type="number"
      defaultValue={value ?? ''}
      disabled={disabled} 
      readOnly={disabled}
      onBlur={e => { if (e.target.value !== String(value ?? '')) onBlur(e.target.value) }}
      className="w-full bg-orange-200 text-slate-800 text-xs px-2 py-2 text-center focus:outline-none focus:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed read-only:cursor-default [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
    />
    {saving && <Loader2 className="w-3 h-3 animate-spin text-slate-700 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />}
  </div>
))

const EditableText = React.memo(({ value, saving, disabled, onBlur }: {
  value: string; saving: boolean; disabled: boolean
  onBlur: (val: string) => void
}) => (
  <div className="relative" onClick={e => e.stopPropagation()}>
    <input
      key={value}
      type="text"
      defaultValue={value}
      disabled={disabled}  
      readOnly={disabled}
      onBlur={e => { if (e.target.value !== value) onBlur(e.target.value) }}
      className="w-full bg-orange-200 text-slate-800 text-xs px-2 py-2 focus:outline-none focus:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed read-only:cursor-default min-w-[80px]"
    />
    {saving && <Loader2 className="w-3 h-3 animate-spin text-slate-700 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />}
  </div>
))

// ─── Main Component ───────────────────────────────────────────────────────────

const DailyOutputTable = ({ rows, setRows, loading, selectedDate, office, filters, setFilters, onRefresh }: Props) => {
  // ── Auth & Edit Mode ───────────────────────────────────────────────────────
  const [canEdit, setCanEdit]   = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [activeCell, setActiveCell] = useState<{ rowIndex: number; colKey: string } | null>(null)
  const getCurrentUser = useCallback((): string => {
    try {
      const s = localStorage.getItem('current_user')
      if (s) return JSON.parse(s).USER_IDXX || 'ADMIN_WEB'
    } catch { /* ignore */ }
    return 'ADMIN_WEB'
  }, [])

  useEffect(() => {
    if (!office) return
    checkWebAccess(office, getCurrentUser())
      .then(res => {
        if (res?.status === 'success' && res?.data?.length > 0) {
          const flag = res.data[0].Flag_Schedule ?? res.data[0].FLAG_SCHEDULE ?? 0
          setCanEdit(Number(flag) === 1)
        }
      })
      .catch(() => setCanEdit(false))
  }, [office, getCurrentUser])

  // Kalau hak akses hilang, paksa editMode off
  useEffect(() => {
    if (!canEdit) setEditMode(false)
  }, [canEdit])

  // ── Filter & Search ────────────────────────────────────────────────────────
  type SortDirection = 'asc' | 'desc' | null

  interface SortConfig {
    key: string
    direction: SortDirection
  }

  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: '', direction: null })

  // Ambil nilai untuk sorting, termasuk kolom hasil kalkulasi
  const getSortValue = (r: any, key: string): string | number => {
    switch (key) {
      case 'actualwork':
        return r.WorkHour && r.Col_BrokenMachine ? r.WorkHour - r.Col_BrokenMachine : 0
      case 'hourT':
        return r.TimeSMV ? 60 / r.TimeSMV : 0
      case 'dailyT':
        return r.TimeSMV && r.WorkHour && r.Col_BrokenMachine
          ? (60 / r.TimeSMV) * (r.WorkHour - r.Col_BrokenMachine)
          : 0
      case 'smvOutput':
        return r.TimeSMV && r.TotalOutputSew ? (r.TimeSMV * r.TotalOutputSew) / 60 : 0
      case 'achievement':
        return r.TotalOutputSew && r.TimeSMV && r.WorkHour && r.Col_BrokenMachine
          ? (r.TotalOutputSew / ((60 / r.TimeSMV) * (r.WorkHour - r.Col_BrokenMachine))) * 100
          : -Infinity
      default:
        return r[key]
    }
  }

  const compareValues = (a: unknown, b: unknown): number => {
    const aEmpty = a === null || a === undefined || a === ''
    const bEmpty = b === null || b === undefined || b === ''
    if (aEmpty && bEmpty) return 0
    if (aEmpty) return 1   // baris kosong selalu ke bawah
    if (bEmpty) return -1

    if (typeof a === 'number' && typeof b === 'number') return a - b

    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
  }

  const handleSort = (key: string) => {
    setSortConfig(prev => {
      if (prev.key !== key) return { key, direction: 'asc' }
      if (prev.direction === 'asc') return { key, direction: 'desc' }
      if (prev.direction === 'desc') return { key, direction: null } // klik ke-3 = reset
      return { key, direction: 'asc' }
    })
  }

  const renderSortIcon = (key: string) => {
    if (sortConfig.key !== key) {
      return <ChevronsUpDown className="w-3 h-3 inline ml-1 opacity-40" />
    }
    if (sortConfig.direction === 'asc') return <ChevronUp className="w-3 h-3 inline ml-1 text-sky-600" />
    if (sortConfig.direction === 'desc') return <ChevronDown className="w-3 h-3 inline ml-1 text-sky-600" />
    return <ChevronsUpDown className="w-3 h-3 inline ml-1 opacity-40" />
  }

  const [globalSearch, setGlobalSearch] = useState('')

  const searchedRows = useMemo(() => {
    let result = rows
    if (filters.machine?.length) result = result.filter(r => filters.machine!.includes(r.NOMACHINE))
    if (filters.line?.length)    result = result.filter(r => filters.line!.includes(r.ASSEMBLY_LINE))
    if (filters.part?.length)    result = result.filter(r => filters.part!.includes(r.Part))
    if (filters.sewing?.length)  result = result.filter(r => filters.sewing!.includes(r.Sewing))
    
    if (globalSearch) {
      const q = globalSearch.toLowerCase()
      result = result.filter(r =>
        [r.Col_Line, r.NOMACHINE, r.ASSEMBLY_LINE, r.Col_Style, r.Col_FileNo,
          r.Col_Color, r.PO_NUMBER, r.EMPL_NMBR, r.OPR_NAME, r.Part, r.Sewing]
          .some(v => String(v ?? '').toLowerCase().includes(q))
      )
    }
    return result
  }, [rows, filters, globalSearch])

  const sortedRows = useMemo(() => {
    if (!sortConfig.key || !sortConfig.direction) return searchedRows
    const dir = sortConfig.direction === 'asc' ? 1 : -1
    return [...searchedRows].sort(
      (a, b) => dir * compareValues(getSortValue(a, sortConfig.key), getSortValue(b, sortConfig.key))
    )
  }, [searchedRows, sortConfig])

  // ── Select options ─────────────────────────────────────────────────────────
  const machineOptions = useMemo(() =>
    Array.from(new Set(rows.map(r => r.NOMACHINE))).filter(Boolean).map(m => ({ value: m, label: m }))
  , [rows])

  const lineOptions = useMemo(() =>
    Array.from(new Set(rows.map(r => r.ASSEMBLY_LINE))).filter(Boolean).map(n => ({ value: n, label: n }))
  , [rows])

  const partOptions = useMemo(() =>
    Array.from(new Set(rows.map(r => r.Part))).filter(Boolean).map(n => ({ value: n, label: n }))
  , [rows])

  const teamOptions = useMemo(() =>
    Array.from(new Set(rows.map(r => r.Sewing))).filter(Boolean).map(n => ({ value: n, label: n }))
  , [rows])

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
        : new Set(searchedRows.map((r, i) => r.Empl_Proc_Id ?? r.ColRowId ?? i))
    )
  }, [searchedRows])

  // ── Cell update ────────────────────────────────────────────────────────────
  const [savingCells, setSavingCells] = useState<Record<string, boolean>>({})

  const handleCellUpdate = useCallback(async (row: DailyOutputRow, rowKey: number, field: string, value: string) => {
    const cellKey = `${rowKey}_${field}`
    const oldValue = (row as any)[field] // simpan nilai lama untuk rollback

    // 1. Update state lokal LANGSUNG (optimistic) — cell langsung berubah tanpa nunggu API
    setRows(prev => prev.map(
      item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
        ? { ...item, [field]: value }
        : item
    ))

    setSavingCells(p => ({ ...p, [cellKey]: true }))
    try {
      const res = await updateDailyOutput({
        factory: office, factory2: office,
        workDate: row.Col_WorkDate || selectedDate,
        colRowId: row.ColRowId ?? 0,
        emplProcId: row.Empl_Proc_Id ?? 0,
        field, value,
        user: getCurrentUser(),
      })

      if (res?.status !== 'success') {
        // 2. Gagal — rollback ke nilai lama
        setRows(prev => prev.map(
          item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
            ? { ...item, [field]: oldValue }
            : item
        ))
        alert('Gagal menyimpan: ' + (res?.message || 'Error'))
      }
    } catch {
      // 3. Error koneksi — rollback juga
      setRows(prev => prev.map(
        item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
          ? { ...item, [field]: oldValue }
          : item
      ))
      alert('Error: Gagal tersambung ke server.')
    } finally {
      setSavingCells(p => ({ ...p, [cellKey]: false }))
    }
  }, [office, selectedDate, getCurrentUser])

  const isSaving = useCallback((rowKey: number, field: string) =>
    !!savingCells[`${rowKey}_${field}`], [savingCells])

  // ── Context Menu ───────────────────────────────────────────────────────────
  const [contextMenu, setContextMenu] = useState<{
    x: number; y: number; row: DailyOutputRow; rowKey: number
  } | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  useEffect(() => {
    if (!contextMenu) return
    const close = () => setContextMenu(null)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [contextMenu])

  const handleRemove = useCallback(async (row: DailyOutputRow) => {
    setContextMenu(null)
    if (!window.confirm(`Hapus data baris ini (Proc ID: ${row.Empl_Proc_Id})?`)) return
    setIsRemoving(true)
    try {
      const res = await removeDailyOutputRow(office, office, row.Col_WorkDate || selectedDate, row.Empl_Proc_Id ?? 0)
      if (res?.status === 'success') { alert('Sukses: ' + res.message); onRefresh() }
      else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsRemoving(false) }
  }, [office, selectedDate, onRefresh])

  // ── Export Excel (tabel utama) ─────────────────────────────────────────────
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = useCallback(async () => {
    setIsExporting(true)
    try {
      await exportDailyOutputToXLSX(searchedRows, `DailyOutput_${office}_${selectedDate}`)
    } catch (e) {
      console.error(e)
      alert('Error: Gagal export Excel.')
    } finally {
      setIsExporting(false)
    }
  }, [searchedRows, office, selectedDate])

  // ── Modal Productivity ─────────────────────────────────────────────────────
  const [isModalOpen, setIsModalOpen]   = useState(false)
  const [activeTab, setActiveTab]       = useState<TabType>('DATA')
  const [prodData, setProdData]         = useState<any[]>([])
  const [prodSummary, setProdSummary]   = useState<any[]>([])
  const [isLoadingProd, setIsLoadingProd]   = useState(false)
  const [isGenerating, setIsGenerating]     = useState(false)
  const [isExportingProd, setIsExportingProd] = useState(false)

  const period = toPeriod(selectedDate) // mis. "202607"

  const openInputModal = useCallback(() => {
    setProdData([])
    setProdSummary([])
    setActiveTab('DATA')
    setIsModalOpen(true)
  }, [])

  const handleViewData = useCallback(async () => {
    setIsLoadingProd(true)
    try {
      if (activeTab === 'DATA') {
        const res = await getProdViewData(office, getCurrentUser(), period)
        setProdData(res?.data || [])
      } else {
        const res = await getProdViewSummary(office, getCurrentUser(), period)
        setProdSummary(res?.data || [])
      }
    } catch { alert('Error: Gagal memuat data produktivitas.') }
    finally { setIsLoadingProd(false) }
  }, [office, activeTab, period, getCurrentUser])

  const handleGenerate = useCallback(async () => {
    if (!window.confirm(`Generate data produktivitas untuk periode ${period}? Proses ini bisa memakan waktu beberapa menit.`)) return
    setIsGenerating(true)
    try {
      // Langkah 1: Send Daily Report
      const res1 = await generateDailyReport(
        office === 'YONGJIN 3-1' ? 'YONGJIN 3' : office,
        office, selectedDate, getCurrentUser()
      )
      if (res1?.status !== 'success') { alert('Gagal Send Daily Report: ' + res1?.message); return }

      // Langkah 2: Generate Prod Data
      const res2 = await generateProdData(period, getCurrentUser())
      if (res2?.status === 'success') {
        alert('Sukses: ' + res2.message)
        // Auto load data setelah generate
        handleViewData()
      } else {
        alert('Gagal Generate Prod Data: ' + res2?.message)
      }
    } catch { alert('Error: Gagal generate data produktivitas.') }
    finally { setIsGenerating(false) }
  }, [office, selectedDate, period, getCurrentUser, handleViewData])

  const handleExportProd = useCallback(async () => {
    const data = activeTab === 'DATA' ? prodData : prodSummary
    if (data.length === 0) { alert('Tidak ada data untuk diekspor.'); return }
    setIsExportingProd(true)
    try {
      await exportProdExcel(data, activeTab, `Productivity_${period}_${activeTab}`)
    } catch { alert('Error: Gagal export Excel.') }
    finally { setIsExportingProd(false) }
  }, [activeTab, prodData, prodSummary, period])

  // ── Virtual Scrolling ──────────────────────────────────────────────────────
  const topScrollRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null); // Ref tabel utama Anda

  useEffect(() => {
    const topScroll = topScrollRef.current;
    const bottomScroll = scrollContainerRef.current;

    if (!topScroll || !bottomScroll) return;

    let isSyncingTop = false;
    let isSyncingBottom = false;

    const handleTopScroll = () => {
      if (isSyncingBottom) {
        isSyncingBottom = false;
        return;
      }
      isSyncingTop = true;
      bottomScroll.scrollLeft = topScroll.scrollLeft;
    };

    const handleBottomScroll = () => {
      if (isSyncingTop) {
        isSyncingTop = false;
        return;
      }
      isSyncingBottom = true;
      topScroll.scrollLeft = bottomScroll.scrollLeft;
    };

    topScroll.addEventListener('scroll', handleTopScroll);
    bottomScroll.addEventListener('scroll', handleBottomScroll);

    return () => {
      topScroll.removeEventListener('scroll', handleTopScroll);
      bottomScroll.removeEventListener('scroll', handleBottomScroll);
    };
  }, [searchedRows]); // Re-run jika data berubah agar kalkulasi lebar tetap pas

  const virtualizer = useVirtualizer({
    count: sortedRows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  })
  const virtualItems = virtualizer.getVirtualItems()

  const focusCell = useCallback((rowIndex: number, colKey: string) => {
    if (rowIndex < 0 || rowIndex >= sortedRows.length) return

    virtualizer.scrollToIndex(rowIndex, { align: 'auto' })

    requestAnimationFrame(() => {
      const cellEl = scrollContainerRef.current?.querySelector<HTMLElement>(
        `[data-row-index="${rowIndex}"][data-col-key="${colKey}"] input, [data-row-index="${rowIndex}"][data-col-key="${colKey}"] select`
      )
      if (cellEl) {
        (cellEl as HTMLInputElement).focus()
        ;(cellEl as HTMLInputElement).select?.()
      }
      setActiveCell({ rowIndex, colKey })
    })
  }, [sortedRows.length, virtualizer])

  const applyPasteGrid = useCallback((text: string) => {
    if (!activeCell || !text) return

    const textRows = text.replace(/\r/g, '').split('\n')
    if (textRows[textRows.length - 1] === '') textRows.pop()
    const grid = textRows.map(row => row.split('\t'))

    const startColIndex = EDITABLE_COLUMNS.findIndex(c => c.key === activeCell.colKey)
    if (startColIndex === -1) return

    grid.forEach((rowValues, rOffset) => {
      const targetRowIndex = activeCell.rowIndex + rOffset
      const targetRow = sortedRows[targetRowIndex]
      if (!targetRow) return
      const rowKey = targetRow.Empl_Proc_Id ?? targetRow.ColRowId ?? targetRowIndex

      rowValues.forEach((rawValue, cOffset) => {
        const col = EDITABLE_COLUMNS[startColIndex + cOffset]
        if (!col) return
        const parsed = parseValueForColumn(col, rawValue)
        if (parsed === undefined) return
        handleCellUpdate(targetRow, rowKey, col.key, parsed)
      })
    })
  }, [activeCell, sortedRows, handleCellUpdate])

  const handleTableKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!activeCell) return
    const target = e.target as HTMLElement
    const isField = target.tagName === 'INPUT' || target.tagName === 'SELECT'
    if (!isField) return

    const colIndex = EDITABLE_COLUMNS.findIndex(c => c.key === activeCell.colKey)
    if (colIndex === -1) return

    const isPasteShortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v'
    if (isPasteShortcut && target.tagName === 'SELECT') {
      e.preventDefault()
      navigator.clipboard.readText()
        .then(text => applyPasteGrid(text))
        .catch(() => alert('Gagal membaca clipboard. Pastikan browser mengizinkan akses clipboard (butuh HTTPS).'))
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault() // stop angka berkurang bawaan input number
        focusCell(activeCell.rowIndex + 1, activeCell.colKey)
        break

      case 'ArrowUp':
        e.preventDefault() // stop angka bertambah bawaan input number
        focusCell(activeCell.rowIndex - 1, activeCell.colKey)
        break

      case 'ArrowRight': {
        const input = target as HTMLInputElement
        // untuk text input, hanya pindah cell kalau kursor sudah di ujung kanan teks
        const atEnd = target.tagName !== 'INPUT' || input.type === 'number' || input.selectionStart === input.value.length
        if (atEnd && colIndex < EDITABLE_COLUMNS.length - 1) {
          e.preventDefault()
          focusCell(activeCell.rowIndex, EDITABLE_COLUMNS[colIndex + 1].key)
        }
        break
      }

      case 'ArrowLeft': {
        const input = target as HTMLInputElement
        const atStart = target.tagName !== 'INPUT' || input.type === 'number' || input.selectionStart === 0
        if (atStart && colIndex > 0) {
          e.preventDefault()
          focusCell(activeCell.rowIndex, EDITABLE_COLUMNS[colIndex - 1].key)
        }
        break
      }

      case 'Enter':
        e.preventDefault()
        target.blur() // trigger simpan (onBlur) dulu
        focusCell(activeCell.rowIndex + 1, activeCell.colKey)
        break

      case 'Tab':
        e.preventDefault()
        if (e.shiftKey) {
          if (colIndex > 0) focusCell(activeCell.rowIndex, EDITABLE_COLUMNS[colIndex - 1].key)
          else if (activeCell.rowIndex > 0) focusCell(activeCell.rowIndex - 1, EDITABLE_COLUMNS[EDITABLE_COLUMNS.length - 1].key)
        } else {
          if (colIndex < EDITABLE_COLUMNS.length - 1) focusCell(activeCell.rowIndex, EDITABLE_COLUMNS[colIndex + 1].key)
          else focusCell(activeCell.rowIndex + 1, EDITABLE_COLUMNS[0].key)
        }
        break
    }
  }, [activeCell, focusCell, applyPasteGrid])
  
  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return <TableSkeleton rows={10} cols={8} showToolbar />
  }

  const sewingOptions = getSewingOptions(office)

  // Lebar tetap untuk kolom yang di-freeze (harus konsisten dgn width asli di tbody)
  // const STICKY_COLS = [
  //   { key: 'checkbox',  width: 30  },
  //   { key: 'workshift', width: 94  },
  //   { key: 'nomachine', width: 99 },
  //   { key: 'sewing',    width: 71 },
  //   { key: 'assembly',  width: 83 },
  //   { key: 'spec',      width: 80  },
  //   { key: 'nik',       width: 82  },
  //   { key: 'oprname',   width: 167 },
  //   { key: 'buyer',     width: 62 },
  //   { key: 'style',     width: 90  },
  // ] as const

  // Hitung offset kumulatif (posisi `left` masing-masing kolom)
  // const STICKY_LEFT = STICKY_COLS.reduce<Record<string, number>>((acc, col, i) => {
  //   acc[col.key] = i === 0 ? 0 : acc[STICKY_COLS[i - 1].key] + STICKY_COLS[i - 1].width
  //   return acc
  // }, {})

  // ─────────────────────────────────────────────────────────────────────────────

  interface ColumnConfig {
    key: string
    type: 'text' | 'number' | 'select'
    options?: string[]
  }

  const EDITABLE_COLUMNS: ColumnConfig[] = [
    { key: 'Col_WorkShift', type: 'select', options: SHIFT_OPTIONS },
    { key: 'Sewing', type: 'select', options: sewingOptions },
    { key: 'SPEC', type: 'text' },
    { key: 'Col_FileNo', type: 'text' },
    { key: 'RPM', type: 'number' },
    { key: 'SetAcrylic', type: 'text' },
    { key: 'WorkDay', type: 'number' },
    { key: 'AcrylicPanel', type: 'text' },
    { key: 'Col_Length', type: 'select', options: LENGTH_OPTIONS },
    { key: 'Prep', type: 'number' },
    { key: 'WorkHour', type: 'number' },
    { key: 'Col_BrokenMachine', type: 'number' },
    { key: 'TimeSMV', type: 'number' },
    { key: 'Remark', type: 'text' },
  ]

  const parseValueForColumn = (col: ColumnConfig, raw: string): any => {
    const value = raw.trim()
    if (value === '') return col.type === 'number' ? undefined : ''

    switch (col.type) {
      case 'number': {
        const n = Number(value.replace(',', '.'))
        return isNaN(n) ? undefined : n
      }
      case 'select': {
        // cocokkan tanpa peduli huruf besar/kecil terhadap opsi yang valid
        return col.options?.find(o => o.toLowerCase() === value.toLowerCase())
      }
      default:
        return value
    }
  }

  const handleTablePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (!activeCell) return
    const text = e.clipboardData.getData('text/plain')
    if (!text) return

    const textRows = text.replace(/\r/g, '').split('\n')
    if (textRows[textRows.length - 1] === '') textRows.pop()
    const grid = textRows.map(row => row.split('\t'))

    if (grid.length === 1 && grid[0].length === 1) return // biarkan paste default untuk 1 sel di text input

    e.preventDefault()
    applyPasteGrid(text)
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

      {/* ── TOOLBAR ──────────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-slate-800 flex gap-3 items-center flex-wrap">

        {/* Edit toggle — hanya tampil kalau punya hak akses */}
        <button
          onClick={() => canEdit && setEditMode(m => !m)}
          disabled={!canEdit}
          title={!canEdit ? 'Anda tidak memiliki hak akses edit' : editMode ? 'Klik untuk mode read-only' : 'Klik untuk mode edit'}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
            !canEdit
              ? 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-50'
              : editMode
                ? 'bg-orange-500 hover:bg-orange-600 text-white ring-2 ring-orange-400'
                : 'bg-orange-400/90 hover:bg-orange-600 text-white'
          }`}
        >
          <PenBoxIcon className="w-4 h-4" />
          {editMode ? 'Edit ON' : 'Edit'}
        </button>

        <button
          onClick={handleExport}
          disabled={isExporting || searchedRows.length === 0}
          className="flex items-center gap-2 bg-lime-600 hover:bg-lime-800 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
        >
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileIcon className="w-4 h-4" />}
          Export
        </button>

        <span className="text-slate-500 text-md">|</span>

        <button
          onClick={openInputModal}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
        >
          <StarsIcon className="w-4 h-4" />Productivity
        </button>

        {selectedRowKeys.size > 0 && (
          <span className="ml-auto text-xs text-amber-400 font-medium bg-amber-900/30 border border-amber-700/50 px-2.5 py-1 rounded-full">
            {selectedRowKeys.size} baris dipilih
          </span>
        )}

        {editMode && (
          <span className="text-xs text-orange-400 font-medium bg-orange-900/20 border border-orange-700/30 px-2.5 py-1 rounded-full">
            ✏️ Mode Edit Aktif
          </span>
        )}
      </div>

      {/* ── FILTER BAR ───────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-slate-800 flex gap-3 items-center flex-wrap">
        <div className="relative">
          <input
            type="text"
            placeholder="Search (style, PO, operator, dll)"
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
        <div className="min-w-[320px]">
          <Select styles={selectStyles} isMulti isClearable placeholder="Filter Part..."
            options={partOptions}
            value={partOptions.filter(o => filters.part?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, part: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>
        <div className="min-w-[200px]">
          <Select styles={selectStyles} isMulti isClearable placeholder="Filter Sewing/Team..."
            options={teamOptions}
            value={teamOptions.filter(o => filters.sewing?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, sewing: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>
        <span className="ml-auto text-xs text-slate-400">{searchedRows.length} baris</span>
      </div>

      {/* ── TABLE ────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col w-full">
        {/* 1. DUMMY TOP SCROLLBAR */}
        {searchedRows.length > 0 && (
          <div 
            ref={topScrollRef} 
            className="overflow-x-auto overflow-y-hidden border-b border-slate-700 bg-slate-900 sticky top-0 z-[60]"
            style={{ height: '12px' }} 
          >
            {/* Lebar div didalamnya disamakan dengan perkiraan total lebar w-max tabel (90px + 100px + dll) */}
            {/* Kita gunakan w-[3100px] atau sesuaikan dengan total akumulasi lebar tabel asli Anda */}
            <div className="h-[1px] w-[3600px]" />
          </div>
        )}
        <div ref={scrollContainerRef} onPaste={handleTablePaste} onKeyDown={handleTableKeyDown} tabIndex={-1} className="max-h-[calc(100vh-280px)] overflow-auto">
          {/* Menggunakan border-separate dan border-spacing-0 agar sticky column tidak rusak/menumpuk */}
          <table className="text-xs whitespace-nowrap border-separate border-spacing-0 w-max table-fixed">
            {searchedRows.length === 0 ? (
              <tbody>
                <tr><td colSpan={36} className="py-10 text-center text-slate-500">Tidak ada data untuk filter saat ini.</td></tr>
              </tbody>
            ) : (
              <>
                {/* TH HEAD */}
                <thead className="sticky top-0 z-40 text-center">
                  <tr>
                    {/* 1. Checkbox (Width: 40px) - sticky left-0 */}
                    <th onClick={toggleSelectAll} className="sticky left-0 top-0 z-50 px-2 py-2 border-b border-r border-slate-700 bg-slate-700 cursor-pointer text-slate-300 hover:bg-slate-600 w-[40px] min-w-[40px] max-w-[40px]">
                      {selectedRowKeys.size > 0 && selectedRowKeys.size === searchedRows.length
                        ? <CheckSquare className="w-3.5 h-3.5 inline text-sky-400" /> : <Square className="w-3.5 h-3.5 inline" />}
                    </th>

                    {/* 2. NO (Width: 40px) - sticky left-[40px] */}
                    <th className="sticky left-[40px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[40px] min-w-[40px] max-w-[40px]">NO</th>

                    {/* 3. WORKSHIFT (Width: 90px) - sticky left-[80px] */}
                    <th onClick={() => handleSort('Col_WorkShift')} className="sticky left-[80px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px] max-w-[90px]">
                      <div className="flex items-center justify-center gap-1">SHIFT {renderSortIcon('Col_WorkShift')}</div>
                    </th>

                    {/* 4. NO MACHINE (Width: 100px) - sticky left-[170px] */}
                    <th onClick={() => handleSort('NOMACHINE')} className="sticky left-[170px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[100px] min-w-[100px] max-w-[100px]">
                      <div className="flex items-center justify-center gap-1">MACHINE {renderSortIcon('NOMACHINE')}</div>
                    </th>

                    {/* 5. SEWING (Width: 80px) - sticky left-[270px] */}
                    <th onClick={() => handleSort('Sewing')} className="sticky left-[270px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px] max-w-[80px]">
                      <div className="flex items-center justify-center gap-1">SEWING {renderSortIcon('Sewing')}</div>
                    </th>

                    {/* 6. ASSEMBLY (Width: 80px) - sticky left-[350px] */}
                    <th onClick={() => handleSort('ASSEMBLY_LINE')} className="sticky left-[350px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px] max-w-[80px]">
                      <div className="flex items-center justify-center gap-1">LINE {renderSortIcon('ASSEMBLY_LINE')}</div>
                    </th>

                    {/* 7. SPEC (Width: 70px) - sticky left-[430px] */}
                    <th onClick={() => handleSort('SPEC')} className="sticky left-[430px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[70px] min-w-[70px] max-w-[70px]">
                      <div className="flex items-center justify-center gap-1">SPEC. {renderSortIcon('SPEC')}</div>
                    </th>

                    {/* 8. NIK (Width: 100px) - sticky left-[500px] */}
                    <th onClick={() => handleSort('EMPL_NMBR')} className="sticky left-[500px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[100px] min-w-[100px] max-w-[100px]">
                      <div className="flex items-center justify-center gap-1">NIK {renderSortIcon('EMPL_NMBR')}</div>
                    </th>

                    {/* 9. OPERATOR NAME (Width: 150px) - sticky left-[600px] + bayangan kanan */}
                    <th onClick={() => handleSort('OPR_NAME')} className="sticky left-[600px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 shadow-[4px_0_6px_-2px_rgba(0,0,0,0.5)] cursor-pointer select-none hover:brightness-95 w-[150px] min-w-[150px] max-w-[150px]">
                      <div className="flex items-center justify-center gap-1">OPERATOR NAME {renderSortIcon('OPR_NAME')}</div>
                    </th>

                    <th onClick={() => handleSort('Col_Style')} className="sticky left-[750px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[120px] min-w-[120px]">
                      <div className="flex items-center justify-center gap-1">STYLE# {renderSortIcon('Col_Style')}</div>
                    </th>

                    {/* --- KOLOM NON-FREEZE (KE KANAN) --- */}
                    <th onClick={() => handleSort('Col_Buyer')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px]">BUYER {renderSortIcon('Col_Buyer')}</th>
                    <th onClick={() => handleSort('Col_FileNo')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[110px] min-w-[110px]">FILE NO# {renderSortIcon('Col_FileNo')}</th>
                    <th onClick={() => handleSort('RPM')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[70px] min-w-[70px]">RPM {renderSortIcon('RPM')}</th>
                    <th onClick={() => handleSort('Col_Type')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px]">ITEM {renderSortIcon('Col_Type')}</th>
                    <th onClick={() => handleSort('Part')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[120px] min-w-[120px]">PART {renderSortIcon('Part')}</th>
                    <th onClick={() => handleSort('SetAcrylic')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[100px] min-w-[100px]">SET/ACRYLIC {renderSortIcon('SetAcrylic')}</th>
                    <th onClick={() => handleSort('WorkDay')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px]">WORK DAY {renderSortIcon('WorkDay')}</th>
                    <th onClick={() => handleSort('AcrylicPanel')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[150px] min-w-[150px]">ACRYLIC PANEL {renderSortIcon('AcrylicPanel')}</th>
                    <th onClick={() => handleSort('Col_Length')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px]">LENGTH {renderSortIcon('Col_Length')}</th>
                    <th onClick={() => handleSort('Prep')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px]">PREPARATION {renderSortIcon('Prep')}</th>
                    <th onClick={() => handleSort('WorkHour')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px]">WORK HOUR {renderSortIcon('WorkHour')}</th>
                    <th onClick={() => handleSort('Col_BrokenMachine')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[100px] min-w-[100px]">BROKEN MCH {renderSortIcon('Col_BrokenMachine')}</th>
                    <th onClick={() => handleSort('TotalOutputSew')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px]">OUTPUT {renderSortIcon('TotalOutputSew')}</th>
                    <th onClick={() => handleSort('actualwork')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[110px] min-w-[110px]">ACTUAL WORK {renderSortIcon('actualwork')}</th>
                    <th onClick={() => handleSort('TimeSMV')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[80px] min-w-[80px]">TIME SMV {renderSortIcon('TimeSMV')}</th>
                    <th onClick={() => handleSort('hourT')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px]">HOURLY TGT {renderSortIcon('hourT')}</th>
                    <th onClick={() => handleSort('dailyT')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px]">DAILY TGT {renderSortIcon('dailyT')}</th>
                    <th onClick={() => handleSort('achievement')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[100px] min-w-[100px]">ACHIEVEMENT {renderSortIcon('achievement')}</th>
                    <th onClick={() => handleSort('Remark')} className="px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[120px] min-w-[120px]">REMARK {renderSortIcon('Remark')}</th>
                    <th onClick={() => handleSort('PO_NUMBER')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[110px] min-w-[110px]">PO NUMBER {renderSortIcon('PO_NUMBER')}</th>
                    <th onClick={() => handleSort('smvOutput')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[110px] min-w-[110px]">SMV × OUT {renderSortIcon('smvOutput')}</th>
                    <th onClick={() => handleSort('DetID')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[90px] min-w-[90px]">GROUP ID {renderSortIcon('DetID')}</th>
                    <th onClick={() => handleSort('ColRowId')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[95px] min-w-[95px]">COL ROW ID {renderSortIcon('ColRowId')}</th>
                    <th onClick={() => handleSort('SPLITID')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[85px] min-w-[85px]">SPLIT ID {renderSortIcon('SPLITID')}</th>
                    <th onClick={() => handleSort('Empl_Proc_Id')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[85px] min-w-[85px]">PROC ID {renderSortIcon('Empl_Proc_Id')}</th>
                    <th onClick={() => handleSort('achievement')} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 cursor-pointer select-none hover:brightness-95 w-[110px] min-w-[110px]">PRODUCTIVITY {renderSortIcon('achievement')}</th>
                  </tr>
                </thead>

                {/* TBODY */}
                <tbody>
                  {virtualItems.length > 0 && virtualItems[0].start > 0 && (
                    <tr><td colSpan={36} style={{ height: virtualItems[0].start }} /></tr>
                  )}

                  {virtualItems.map(virtualRow => {
                    const r = sortedRows[virtualRow.index]
                    const rowKey = r.Empl_Proc_Id ?? r.ColRowId ?? virtualRow.index
                    const isSelected = selectedRowKeys.has(rowKey)
                    const prevRow = virtualRow.index > 0 ? sortedRows[virtualRow.index - 1] : null
                    
                    // Logika break mesin
                    const isMachineBreak = prevRow && prevRow.NOMACHINE !== r.NOMACHINE
                    const topBorderClass = isMachineBreak ? 'border-t-2 border-t-red-500' : 'border-t border-slate-800'

                    const actualwork = r.WorkHour && r.Col_BrokenMachine ? (r.WorkHour - r.Col_BrokenMachine) : 0
                    const hourT = r.TimeSMV ? (60 / r.TimeSMV).toFixed(0) : 0
                    const dailyT = r.TimeSMV && r.WorkHour && r.Col_BrokenMachine ? ((60 / r.TimeSMV)* (r.WorkHour - r.Col_BrokenMachine)).toFixed(0) : 0
                    const smvOutput = r.TimeSMV && r.TotalOutputSew ? ((r.TimeSMV * r.TotalOutputSew) / 60).toFixed(2) : '-'
                    const achievement = r.TotalOutputSew && r.TimeSMV && r.WorkHour && r.Col_BrokenMachine ? 
                      ((r.TotalOutputSew / ((60 / r.TimeSMV)* (r.WorkHour - r.Col_BrokenMachine))) * 100).toFixed(2) + '%' : '-'
                    
                    const ro = !editMode 
                    const stickyBg = isSelected ? 'bg-sky-950' : 'bg-slate-900 group-hover:bg-slate-800'
                    
                    return (
                      <tr key={rowKey} data-index={virtualRow.index} ref={virtualizer.measureElement}
                        className="cursor-pointer group"
                        onContextMenu={e => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, row: r, rowKey }) }}
                      >
                        {/* TD 1 (Freeze Checkbox) */}
                        <td className={`sticky left-0 z-10 px-2 py-1 text-center border-b border-r border-slate-800 w-[40px] min-w-[40px] max-w-[40px] ${stickyBg} ${topBorderClass}`} onClick={e => toggleRowSelect(rowKey, e)}>
                          {isSelected ? <CheckSquare className="w-3.5 h-3.5 inline text-sky-400" /> : <Square className="w-3.5 h-3.5 inline text-slate-600 group-hover:text-slate-400" />}
                        </td>

                        {/* TD 2 (Freeze NO) */}
                        <td className={`sticky left-[40px] z-10 px-3 py-2 text-center border-b border-r border-slate-800 w-[40px] min-w-[40px] max-w-[40px] text-slate-400 ${stickyBg} ${topBorderClass}`}>
                          {virtualRow.index + 1}
                        </td>

                        {/* TD 3 (Freeze WORKSHIFT) */}
                        <td data-row-index={virtualRow.index} data-col-key="Col_WorkShift"
                          className={`sticky left-[80px] z-10 p-0 border-b border-r bg-orange-200 w-[90px] min-w-[90px] max-w-[90px] ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Col_WorkShift' ? 'ring-2 ring-sky-500 relative z-20' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_WorkShift' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_WorkShift' })}
                        >
                          <EditableSelect value={r.Col_WorkShift ?? ''} options={SHIFT_OPTIONS} saving={isSaving(rowKey, 'Col_WorkShift')} disabled={ro} 
                            onChange={val => handleCellUpdate(r, rowKey, 'Col_WorkShift', val)} />
                        </td>

                        {/* TD 4 (Freeze NOMACHINE) */}
                        <td className={`sticky left-[170px] z-10 px-3 py-2 text-slate-200 border-b border-r border-slate-800 w-[100px] min-w-[100px] max-w-[100px] ${stickyBg} ${topBorderClass}`}>
                          <div className="w-[100px] max-w-[100px] truncate" title={r.NOMACHINE}>{r.NOMACHINE}</div>
                        </td>

                        {/* TD 5 (Freeze Sewing) */}
                        <td data-row-index={virtualRow.index} data-col-key="Sewing"
                          className={`sticky left-[270px] z-10 p-0 border-b border-r bg-orange-200 w-[80px] min-w-[80px] max-w-[80px] ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Sewing' ? 'ring-2 ring-sky-500 relative z-20' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Sewing' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Sewing' })}
                        >
                          <EditableSelect value={r.Sewing ?? ''} options={sewingOptions} saving={isSaving(rowKey, 'Sewing')} disabled={ro}
                            onChange={val => handleCellUpdate(r, rowKey, 'Sewing', val)} />
                        </td>

                        {/* TD 6 (Freeze Assembly) */}
                        <td className={`sticky left-[350px] z-10 px-3 py-2 text-slate-200 border-b border-r border-slate-800 w-[80px] min-w-[80px] max-w-[80px] ${stickyBg} ${topBorderClass}`}>
                          <div className="w-[80px] max-w-[80px] truncate" title={r.ASSEMBLY_LINE ?? '-'}>{r.ASSEMBLY_LINE ?? '-'}</div>
                        </td>

                        {/* TD 7 (Freeze SPEC) */}
                        <td data-row-index={virtualRow.index} data-col-key="SPEC"
                          className={`sticky left-[430px] z-10 p-0 border-b border-r bg-orange-200 w-[70px] min-w-[70px] max-w-[70px] ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'SPEC' ? 'ring-2 ring-sky-500 relative z-20' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'SPEC' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'SPEC' })}
                        >
                          <EditableText value={r.SPEC ?? ''} saving={isSaving(rowKey, 'SPEC')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'SPEC', val)} />
                        </td>

                        {/* TD 8 (Freeze NIK) */}
                        <td className={`sticky left-[500px] z-10 px-3 py-2 text-slate-200 border-b border-r border-slate-800 w-[100px] min-w-[100px] max-w-[100px] ${stickyBg} ${topBorderClass}`}>
                          <div className="w-[100px] max-w-[100px] truncate" title={r.EMPL_NMBR ?? '-'}>{r.EMPL_NMBR ?? '-'}</div>
                        </td>

                        {/* TD 9 (Freeze OPR NAME + Bayangan Kanan) */}
                        <td className={`sticky left-[600px] z-10 px-3 py-2 text-slate-200 border-b border-r border-slate-800 shadow-[4px_0_6px_-2px_rgba(0,0,0,0.5)] w-[150px] min-w-[150px] max-w-[150px] truncate ${stickyBg} ${topBorderClass}`}>
                          <span className="inline-block w-full truncate" title={r.OPR_NAME ?? '-'}>
                            {r.OPR_NAME ?? '-'}
                          </span>
                        </td>

                        {/* TD 9 (Freeze STYLE + Bayangan Kanan) */}
                        <td className={`sticky left-[750px] z-10 px-3 py-2 text-center text-slate-200 border-b border-r border-slate-800  w-[100px] min-w-[100px] max-w-[100px] ${stickyBg} ${topBorderClass}`}>
                          <div className="w-[80px] max-w-[80px] truncate" title={r.Col_Style ?? '-'}>{r.Col_Style ?? '-'}</div>
                        </td>

                        {/* --- DATA SEL NON-FREEZE (KE KANAN) --- */}
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs ${topBorderClass}`}>{r.Col_Buyer ?? '-'}</td>
                        
                        {/* File No */}
                        <td data-row-index={virtualRow.index} data-col-key="Col_FileNo"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Col_FileNo' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_FileNo' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_FileNo' })}
                        >
                          <EditableText value={r.Col_FileNo ?? ''} saving={isSaving(rowKey, 'Col_FileNo')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'Col_FileNo', val)} />
                        </td>

                        {/* RPM */}
                        <td data-row-index={virtualRow.index} data-col-key="RPM"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'RPM' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'RPM' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'RPM' })}
                        >
                          <EditableNumber value={r.RPM !== undefined ? Number(r.RPM) : undefined} saving={isSaving(rowKey, 'RPM')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'RPM', val)} />
                        </td>

                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs ${topBorderClass}`}>{r.Col_Type ?? '-'}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs w-[180px] min-w-[180px] max-w-[180px] overflow-hidden truncate ${topBorderClass}`}>
                          <span className="block w-full truncate" title={r.Part ?? '-'}>
                            {r.Part ?? '-'}
                          </span>
                        </td>

                        {/* Set Acrylic */}
                        <td data-row-index={virtualRow.index} data-col-key="SetAcrylic"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'SetAcrylic' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'SetAcrylic' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'SetAcrylic' })}
                        >
                          <EditableText value={r.SetAcrylic ?? ''} saving={isSaving(rowKey, 'SetAcrylic')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'SetAcrylic', val)} />
                        </td>

                        {/* Work Day */}
                        <td data-row-index={virtualRow.index} data-col-key="WorkDay"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'WorkDay' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'WorkDay' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'WorkDay' })}
                        >
                          <EditableNumber value={r.WorkDay} saving={isSaving(rowKey, 'WorkDay')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'WorkDay', val)} />
                        </td>

                        {/* Acrylic Panel */}
                        <td data-row-index={virtualRow.index} data-col-key="AcrylicPanel"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'AcrylicPanel' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'AcrylicPanel' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'AcrylicPanel' })}
                        >
                          <EditableText value={r.AcrylicPanel ?? ''} saving={isSaving(rowKey, 'AcrylicPanel')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'AcrylicPanel', val)} />
                        </td>

                        {/* Length */}
                        <td data-row-index={virtualRow.index} data-col-key="Col_Length"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Col_Length' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_Length' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_Length' })}
                        >
                          <EditableSelect value={r.Col_Length ?? ''} options={LENGTH_OPTIONS} saving={isSaving(rowKey, 'Col_Length')} disabled={ro} onChange={val => handleCellUpdate(r, rowKey, 'Col_Length', val)} />
                        </td>

                        {/* Prep */}
                        <td data-row-index={virtualRow.index} data-col-key="Prep"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Prep' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Prep' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Prep' })}
                        >
                          <EditableNumber value={r.Prep !== undefined ? Number(r.Prep) : undefined} saving={isSaving(rowKey, 'Prep')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'Prep', val)} />
                        </td>

                        {/* Work Hour */}
                        <td data-row-index={virtualRow.index} data-col-key="WorkHour"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'WorkHour' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'WorkHour' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'WorkHour' })}
                        >
                          <EditableNumber value={r.WorkHour} saving={isSaving(rowKey, 'WorkHour')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'WorkHour', val)} />
                        </td>

                        {/* Broken Machine */}
                        <td data-row-index={virtualRow.index} data-col-key="Col_BrokenMachine"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Col_BrokenMachine' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_BrokenMachine' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Col_BrokenMachine' })}
                        >
                          <EditableNumber value={r.Col_BrokenMachine} saving={isSaving(rowKey, 'Col_BrokenMachine')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'Col_BrokenMachine', val)} />
                        </td>

                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{r.TotalOutputSew ?? '-'}</td>
                        <td className={`px-3 py-2 text-center border-b border-r border-slate-800 text-xs text-slate-400 ${topBorderClass}`}>{actualwork}</td>

                        {/* Time SMV */}
                        <td data-row-index={virtualRow.index} data-col-key="TimeSMV"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'TimeSMV' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'TimeSMV' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'TimeSMV' })}
                        >
                          <EditableNumber value={r.TimeSMV} saving={isSaving(rowKey, 'TimeSMV')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'TimeSMV', val)} />
                        </td>

                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{hourT}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{dailyT}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center font-medium ${topBorderClass}`}>{achievement}</td>

                        {/* Remark */}
                        <td data-row-index={virtualRow.index} data-col-key="Remark"
                          className={`p-0 border-b border-r bg-orange-200 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'Remark' ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}
                          onClick={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Remark' })}
                          onFocusCapture={() => setActiveCell({ rowIndex: virtualRow.index, colKey: 'Remark' })}
                        >
                          <EditableText value={r.Remark ?? ''} saving={isSaving(rowKey, 'Remark')} disabled={ro} onBlur={val => handleCellUpdate(r, rowKey, 'Remark', val)} />
                        </td>

                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs ${topBorderClass}`}>{r.PO_NUMBER ?? '-'}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{smvOutput}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{r.DetID ?? '-'}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{r.ColRowId ?? '-'}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{r.SPLITID ?? '-'}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{r.Empl_Proc_Id ?? '-'}</td>
                        <td className={`px-3 py-2 text-slate-200 border-b border-r border-slate-800 text-xs text-center ${topBorderClass}`}>{achievement}</td>
                      </tr>
                    )
                  })}
                  
                  {virtualItems.length > 0 && (() => {
                    const last = virtualItems[virtualItems.length - 1]
                    const pad  = virtualizer.getTotalSize() - last.end
                    return pad > 0 ? <tr><td colSpan={36} style={{ height: pad }} /></tr> : null
                  })()}
                </tbody>
              </>
            )}
          </table>
        </div>
      </div>

      {/* ── CONTEXT MENU ─────────────────────────────────────────────────────── */}
      {contextMenu && (
        <div
          className="fixed z-[9999] bg-slate-800 border border-slate-700 rounded-lg shadow-2xl py-1 min-w-[160px] text-sm"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={() => handleRemove(contextMenu.row)}
            disabled={isRemoving}
            className="w-full text-left px-4 py-2 text-red-400 hover:bg-red-950/40 disabled:opacity-50 flex items-center gap-2"
          >
            {isRemoving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            Remove
          </button>
        </div>
      )}

      {/* ── MODAL PRODUCTIVITY ───────────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-7xl h-[90vh] shadow-2xl overflow-hidden flex flex-col">

            {/* Header modal */}
            <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold text-white">Productivity — Former Output</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toolbar modal */}
            <div className="px-6 py-4 border-b border-slate-800 shrink-0">
              <div className="grid grid-cols-2 gap-4 items-end">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Factory</label>
                    <input type="text" value={office} disabled
                      className="w-full bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-400 cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Period</label>
                    <input type="text" value={period} disabled
                      className="w-full bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-400 cursor-not-allowed" />
                  </div>
                </div>
                <div className="ml-auto flex gap-3 items-end flex-wrap">
                  <button
                    onClick={handleViewData}
                    disabled={isLoadingProd}
                    className="flex items-center gap-2 bg-sky-400/90 hover:bg-sky-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
                  >
                    {isLoadingProd ? <Loader2 className="w-4 h-4 animate-spin" /> : <ViewIcon className="w-4 h-4" />}
                    View Data
                  </button>
                  <button
                    onClick={handleExportProd}
                    disabled={isExportingProd}
                    className="flex items-center gap-2 bg-lime-600 hover:bg-lime-800 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
                  >
                    {isExportingProd ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileIcon className="w-4 h-4" />}
                    Export
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="flex items-center gap-2 bg-yellow-700 hover:bg-orange-900 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <StarsIcon className="w-4 h-4" />}
                    {isGenerating ? 'Generating...' : 'Generate'}
                  </button>
                </div>
              </div>
            </div>

            {/* Tab DATA / SUMMARY */}
            <div className="px-6 pt-3 border-b border-slate-800 shrink-0 flex gap-1">
              {(['DATA', 'SUMMARY'] as TabType[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeTab === tab
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Konten tabel */}
            <div className="flex-1 overflow-auto">
              {isLoadingProd ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
                  <span className="text-sm">Memuat data produktivitas...</span>
                </div>
              ) : activeTab === 'DATA' ? (
                /* ── Tab DATA ── */
                <DataTab rows={prodData} />
              ) : (
                /* ── Tab SUMMARY ── */
                <SummaryTab rows={prodSummary} />
              )}
            </div>

            {/* Footer modal */}
            <div className="px-6 py-3 bg-slate-800/30 border-t border-slate-800 flex justify-between items-center shrink-0">
              <div className="text-xs text-slate-400">
                {activeTab === 'DATA' ? prodData.length : prodSummary.length} baris
              </div>
              <button onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Tab DATA Component ───────────────────────────────────────────────────────
// Header: WORK DATE | kolom-kolom factory (sesuai SP FO_PROD_VIEWDATA)
// Baris AVERAGE di atas (baris pertama dari SP) ditampilkan dengan background kuning

const DataTab = React.memo(({ rows }: { rows: any[] }) => {
  if (rows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 text-sm">
        Tidak ada data. Klik "View Data" untuk memuat.
      </div>
    )
  }

  return (
    <table className="w-full text-xs whitespace-nowrap border-collapse">
      <thead className="bg-slate-800 text-slate-200 sticky top-0">
        <tr>
          <th className="px-4 py-2.5 border border-slate-700 text-left">WORK DATE</th>
          <th className="px-4 py-2.5 border border-slate-700 text-center">YJ1 TOTAL</th>
          <th className="px-4 py-2.5 border border-slate-700 text-center">YJ2 TOTAL</th>
          <th className="px-4 py-2.5 border border-slate-700 text-center">YJ3 SUB TOTAL</th>
          <th className="px-4 py-2.5 border border-slate-700 text-center">YJ3-1 SUB TOTAL</th>
          <th className="px-4 py-2.5 border border-slate-700 text-center">YJ3 TOTAL</th>
          <th className="px-4 py-2.5 border border-slate-700 text-center">GRAND TOTAL</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const isAverage = String(r.WORK_DATE ?? '').toUpperCase() === 'AVERAGE'
          const fmt = (v: any) => {
            if (v === null || v === undefined || v === 0) return '-'
            return typeof v === 'number' ? (v).toFixed(2) + '%' : v
          }
          return (
            <tr key={i}
              className={`border-t border-slate-800 ${isAverage ? 'bg-yellow-100/10 font-semibold text-yellow-300' : 'hover:bg-slate-800/40'}`}
            >
              <td className="px-4 py-2 border border-slate-800">{isAverage ? 'AVERAGE' : r.WORK_DATE}</td>
              <td className="px-4 py-2 border border-slate-800 text-center">{fmt(r.YJ1_TOTAL)}</td>
              <td className="px-4 py-2 border border-slate-800 text-center">{fmt(r.YJ2_TOTAL)}</td>
              <td className="px-4 py-2 border border-slate-800 text-center">{fmt(r.YJ3_SUBTOTAL)}</td>
              <td className="px-4 py-2 border border-slate-800 text-center">{fmt(r.YJ31_SUBTOTAL)}</td>
              <td className="px-4 py-2 border border-slate-800 text-center">{fmt(r.YJ3_TOTAL)}</td>
              <td className="px-4 py-2 border border-slate-800 text-center">{fmt(r.GRAND_TOTAL)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
})

// ─── Tab SUMMARY Component ────────────────────────────────────────────────────
// Header multi-level: YJ3 (merah besar) → YJ3 PROD.1 / YJ3 PROD.2 → OUTPUT/WORKHOUR/PRODUCTIVITY

const SummaryTab = React.memo(({ rows }: { rows: any[] }) => {
  if (rows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 text-sm">
        Tidak ada data. Klik "View Data" untuk memuat.
      </div>
    )
  }

  const fmt = (v: any) => {
    if (v === null || v === undefined) return '-'
    if (typeof v === 'number' && v === 0) return '-'
    return typeof v === 'number' ? v.toFixed(2) : v
  }

  const fmtPct = (v: any) => {
    if (v === null || v === undefined || v === 0) return '-'
    return typeof v === 'number' ? (v).toFixed(2) + '%' : v
  }

  return (
    <table className="w-full text-xs whitespace-nowrap border-collapse">
      <thead className="sticky top-0 text-center">
        {/* Baris 1: grup factory besar */}
        <tr className="bg-slate-800 text-slate-200">
          <th rowSpan={3} className="px-4 py-2 border border-slate-700 text-left">WORK DATE</th>
          <th colSpan={7} className="px-3 py-2 border border-slate-700 bg-slate-600">YJ1</th>
          <th colSpan={7} className="px-3 py-2 border border-slate-700 bg-slate-600">YJ2</th>
          <th colSpan={7} className="px-3 py-2 border border-slate-700 bg-red-700">YJ3</th>
          <th colSpan={4} className="px-3 py-2 border border-slate-700 bg-red-700">YJ3-1</th>
          <th rowSpan={3} className="px-3 py-2 border border-slate-700 bg-slate-600">YJ3 TOTAL</th>
          <th rowSpan={3} className="px-3 py-2 border border-slate-700 bg-slate-600">GRAND TOTAL</th>
        </tr>
        {/* Baris 2: sub-grup PROD */}
        <tr className="bg-slate-700 text-slate-300">
          {/* YJ1 */}
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600">YJ1 PROD.1</th>
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600">YJ1 PROD.2</th>
          <th rowSpan={2} className="px-2 py-1.5 border border-slate-600">SUB TOTAL YJ1</th>
          {/* YJ2 */}
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600">YJ2 PROD.1</th>
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600">YJ2 PROD.2</th>
          <th rowSpan={2} className="px-2 py-1.5 border border-slate-600">SUB TOTAL YJ2</th>
          {/* YJ3 */}
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600 bg-red-800/50">YJ3 PROD.1</th>
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600 bg-red-800/50">YJ3 PROD.2</th>
          <th rowSpan={2} className="px-2 py-1.5 border border-slate-600 bg-red-800/50">SUB TOTAL YJ3</th>
          {/* YJ3-1 */}
          <th colSpan={3} className="px-2 py-1.5 border border-slate-600 bg-red-800/50">YJ3-1 PROD</th>
          <th rowSpan={2} className="px-2 py-1.5 border border-slate-600 bg-red-800/50">SUB TOTAL YJ3-1</th>
        </tr>
        {/* Baris 3: kolom detail OUTPUT / WORKHOUR / PRODUCTIVITY */}
        <tr className="bg-slate-700 text-slate-400 text-[10px]">
          {/* YJ1 PROD.1 */}
          <th className="px-2 py-1 border border-slate-600">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600">PRODUCTIVITY</th>
          {/* YJ1 PROD.2 */}
          <th className="px-2 py-1 border border-slate-600">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600">PRODUCTIVITY</th>
          {/* YJ2 PROD.1 */}
          <th className="px-2 py-1 border border-slate-600">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600">PRODUCTIVITY</th>
          {/* YJ2 PROD.2 */}
          <th className="px-2 py-1 border border-slate-600">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600">PRODUCTIVITY</th>
          {/* YJ3 PROD.1 */}
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">PRODUCTIVITY</th>
          {/* YJ3 PROD.2 */}
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">PRODUCTIVITY</th>
          {/* YJ3-1 PROD */}
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">OUTPUT</th>
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">WORKHOUR</th>
          <th className="px-2 py-1 border border-slate-600 bg-red-900/30">PRODUCTIVITY</th>
        </tr>
      </thead>
      <tbody className="text-slate-300">
        {rows.map((r, i) => {
          const isTotal = String(r.WORK_DATE ?? '').toUpperCase() === 'TOTAL'
          return (
            <tr key={i}
              className={`border-t border-slate-800 ${isTotal ? 'bg-slate-700/50 font-semibold text-sky-300' : 'hover:bg-slate-800/40'}`}
            >
              <td className="px-4 py-2 border border-slate-800">{r.WORK_DATE}</td>
              {/* YJ1 PROD.1 */}
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ1_OUTPUT_PROD1)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ1_WH_PROD1)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmtPct(r.YJ1_PROD1)}</td>
              {/* YJ1 PROD.2 */}
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ1_OUTPUT_PROD2)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ1_WH_PROD2)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmtPct(r.YJ1_PROD2)}</td>
              {/* YJ1 SUBTOTAL */}
              <td className="px-3 py-2 border border-slate-800 text-center font-medium">{fmtPct(r.YJ1_TOTAL)}</td>
              {/* YJ2 PROD.1 */}
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ2_OUTPUT_PROD1)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ2_WH_PROD1)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmtPct(r.YJ2_PROD1)}</td>
              {/* YJ2 PROD.2 */}
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ2_OUTPUT_PROD2)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmt(r.YJ2_WH_PROD2)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center">{fmtPct(r.YJ2_PROD2)}</td>
              {/* YJ2 SUBTOTAL */}
              <td className="px-3 py-2 border border-slate-800 text-center font-medium">{fmtPct(r.YJ2_TOTAL)}</td>
              {/* YJ3 PROD.1 */}
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmt(r.YJ3_OUTPUT_PROD1)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmt(r.YJ3_WH_PROD1)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmtPct(r.YJ3_PROD1)}</td>
              {/* YJ3 PROD.2 */}
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmt(r.YJ3_OUTPUT_PROD2)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmt(r.YJ3_WH_PROD2)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmtPct(r.YJ3_PROD2)}</td>
              {/* YJ3 SUBTOTAL */}
              <td className="px-3 py-2 border border-slate-800 text-center font-medium bg-red-950/10">{fmtPct(r.YJ3_SUBTOTAL)}</td>
              {/* YJ3-1 PROD */}
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmt(r.YJ31_OUTPUT_PROD)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmt(r.YJ31_WH_PROD)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center bg-red-950/10">{fmtPct(r.YJ31_PROD)}</td>
              {/* YJ3-1 SUBTOTAL */}
              <td className="px-3 py-2 border border-slate-800 text-center font-medium bg-red-950/10">{fmtPct(r.YJ31_SUBTOTAL)}</td>
              {/* YJ3 TOTAL + GRAND TOTAL */}
              <td className="px-3 py-2 border border-slate-800 text-center font-semibold">{fmtPct(r.YJ3_TOTAL)}</td>
              <td className="px-3 py-2 border border-slate-800 text-center font-semibold">{fmtPct(r.GRAND_TOTAL)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
})

export default DailyOutputTable