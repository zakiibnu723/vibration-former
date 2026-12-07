import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import Select from 'react-select'
import { CheckSquare, ChevronDown, ChevronsUpDown, ChevronUp, Copy, FileIcon, Loader2, Move3dIcon, PlusCircle, RotateCcw, SplitSquareHorizontal, Square, Trash2, X } from 'lucide-react'
import { useVirtualizer } from '@tanstack/react-virtual'
import TableSkeleton from '@/components/ui/TableSkeleton'

import type { FormerOutputRow } from '@/features/FormerOutput/Recording/types/RecordingOutput'
import { FORMER_OUTPUT_HOUR_SLOTS } from '@/features/FormerOutput/Recording/types/RecordingOutput'
import { 
  updateFormerOutputInOut,
  copyFormerOutputRecording,
  setFormerOutputOperator,
  splitFormerOutputQty,
  syncFormerOutputMonitoring,
  viewFormerOutputMonitoring,
  addFormerOutputRecording,
  resetFormerOutputRow,
  deleteFormerOutputRows,
  deleteAllFormerOutputRecording,
  finishFormerOutputRow,
  getMachineList,
  updateFormerOutputField,
  exportRecordingToXLSX,
  MoveFactoryFormerOutput,
  //checkWebAccess,
 } from '@/features/FormerOutput/Recording/api/RecordingOutput'

type Props = {
  rows: FormerOutputRow[]
  setRows: React.Dispatch<React.SetStateAction<FormerOutputRow[]>>
  loading: boolean
  selectedDate: string
  office: string
  filters: { machine?: string[]; line?: string[]; part?: string[] }
  setFilters: React.Dispatch<React.SetStateAction<any>>
  onRefresh: () => void
}

type ContextMenuState = {
  x: number
  y: number
  row: FormerOutputRow
  rowKey: number
} | null

// ─── Constants ────────────────────────────────────────────────────────────────

const dynamicColCount = FORMER_OUTPUT_HOUR_SLOTS.length * 2
// 1 checkbox + 18 kolom statis + jam dinamis + 8 kolom akhir
const totalColSpan = 1 + 18 + dynamicColCount + 8

const ROW_HEIGHT = 40 // px, estimasi tinggi row normal (dipakai virtual scrolling)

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

const getStatusAssColorClass = (statusAss?: string | number | null) => {
  const val = String(statusAss ?? '').trim();
  if (val === "1") return 'text-red-500';
  if (val === "9") return 'text-green-500';
  return 'text-slate-200';
};

const getStatusAssColorClassInput = (statusAss?: string | number | null) => {
  const val = String(statusAss ?? '').trim();
  if (val === "1") return 'text-red-500';
  if (val === "9") return 'text-green-500';
  return 'text-slate-800';
};



// ─── Main Component ───────────────────────────────────────────────────────────

const FormerOutputTable = ({ rows, setRows, loading, selectedDate, office, filters, setFilters, onRefresh }: Props) => {
  const [isExporting, setIsExporting] = useState(false)
  // ── Access & Auth ──────────────────────────────────────────────────────────
  //const [canEdit, setCanEdit] = useState(false)
  const [activeCell, setActiveCell] = useState<{ rowIndex: number; colKey: string } | null>(null)

  type SortDirection = 'asc' | 'desc' | null
  interface SortConfig { key: string; direction: SortDirection }
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: '', direction: null })
  const getCurrentUser = useCallback((): string => {
    try {
      const s = localStorage.getItem('current_user')
      if (s) return JSON.parse(s).USER_IDXX || 'ADMIN_WEB'
    } catch { /* ignore */ }
    return 'ADMIN_WEB'
  }, [])

  // useEffect(() => {
  //   if (!office) return
  //   const fetchAccess = async () => {
  //     try {
  //       const res = await checkWebAccess(office, getCurrentUser())
  //       if (res?.status === 'success' && res?.data?.length > 0) {
  //         const flag = res.data[0].Flag_Schedule ?? res.data[0].FLAG_SCHEDULE ?? 0
  //         setCanEdit(Number(flag) === 1)
  //       }
  //     } catch { setCanEdit(false) }
  //   }
  //   fetchAccess()
  // }, [office, getCurrentUser])

  // ── Filter & Search ────────────────────────────────────────────────────────
  const [globalSearch, setGlobalSearch] = useState('')

  const searchedRows = useMemo(() => {
    let result = rows
    if (filters.machine?.length) result = result.filter(r => filters.machine!.includes(r.NOMACHINE))
    if (filters.line?.length) result = result.filter(r => filters.line!.includes(r.NAMELINE))
    if (filters.part?.length) result = result.filter(r => filters.part!.includes(r.Part))
    if (globalSearch) {
      const q = globalSearch.toLowerCase()
      result = result.filter(r =>
        [r.Col_Line, r.NOMACHINE, r.NAMELINE, r.Col_Style, r.Col_FileNo,
          r.Col_Color, r.PO_NUMBER, r.EMPL_NMBR, r.OPR_NAME, r.Part]
          .some(v => String(v ?? '').toLowerCase().includes(q))
      )
    }
    return result
  }, [rows, filters, globalSearch])

  const getSortValue = (r: FormerOutputRow, key: string): string | number => {
    return (r as any)[key]
  }

  const compareValues = (a: unknown, b: unknown): number => {
    const aEmpty = a === null || a === undefined || a === ''
    const bEmpty = b === null || b === undefined || b === ''
    if (aEmpty && bEmpty) return 0
    if (aEmpty) return 1
    if (bEmpty) return -1
    if (typeof a === 'number' && typeof b === 'number') return a - b
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
  }

  const handleSort = (key: string) => {
    setSortConfig(prev => {
      if (prev.key !== key) return { key, direction: 'asc' }
      if (prev.direction === 'asc') return { key, direction: 'desc' }
      if (prev.direction === 'desc') return { key, direction: null }
      return { key, direction: 'asc' }
    })
  }

  const renderSortIcon = (key: string) => {
    if (sortConfig.key !== key) return <ChevronsUpDown className="w-3 h-3 inline ml-1 opacity-40" />
    if (sortConfig.direction === 'asc') return <ChevronUp  className="w-3 h-3 inline ml-1 text-sky-600" />
    if (sortConfig.direction === 'desc') return <ChevronDown className="w-3 h-3 inline ml-1 text-sky-600" />
    return <ChevronsUpDown className="w-3 h-3 inline ml-1 opacity-40" />
  }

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
    Array.from(new Set(rows.map(r => r.NAMELINE))).filter(Boolean).map(n => ({ value: n, label: n }))
  , [rows])

  const partOptions = useMemo(() =>
    Array.from(new Set(rows.map(r => r.Part))).filter(Boolean).map(n => ({ value: n, label: n }))
  , [rows])

  // ── Balance Map ────────────────────────────────────────────────────────────
  // Balance sama untuk semua baris dalam satu grup.
  const balanceMap = useMemo(() => {
    const groupTotals = new Map<string, { totalOutput: number; prodQty: number }>()

    rows.forEach(r => {
      const groupKey = `${r.Col_GroupNo ?? ''}_${r.Part ?? ''}`
      const existing = groupTotals.get(groupKey)
      const output = Number(r.TotalOutputSew ?? 0)
      const prodQty = Number(r.Col_ProdQty ?? 0)

      if (existing) {
        existing.totalOutput += output
        // Col_ProdQty seharusnya sama di semua baris satu grup, pakai yang pertama
      } else {
        groupTotals.set(groupKey, { totalOutput: output, prodQty })
      }
    })

    // Hasilkan map groupKey → balance
    const result = new Map<string, number>()
    groupTotals.forEach((val, key) => {
      result.set(key, val.prodQty - val.totalOutput)
    })
    return result
  }, [rows])

  // ── Multi-select (checkbox) ────────────────────────────────────────────────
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
    if (selectedRowKeys.size === searchedRows.length) {
      setSelectedRowKeys(new Set())
    } else {
      setSelectedRowKeys(new Set(searchedRows.map((r, i) => r.Empl_Proc_Id ?? r.ColRowId ?? i)))
    }
  }, [selectedRowKeys, searchedRows])

  // ── Grid IN/OUT values & saving state ─────────────────────────────────────
  const [gridValues, setGridValues] = useState<Record<string, number>>({})
  const [savingCells, setSavingCells] = useState<Record<string, boolean>>({})

  const handleSaveCell = useCallback(async (row: FormerOutputRow, rowKey: number, slot: string, qtyType: 'IN' | 'OUT', value: number) => {
    const cellKey = `${rowKey}_${slot}_${qtyType}`
    const oldValue = gridValues[cellKey] ?? Number(row[`${slot}_${qtyType}` as keyof FormerOutputRow] ?? 0)

    setGridValues(p => ({ ...p, [cellKey]: value }))
    setSavingCells(p => ({ ...p, [cellKey]: true }))
    try {
      const res = await updateFormerOutputInOut({
        factory: office, factory2: office,
        workDate: row.Col_WorkDate || selectedDate,
        timeHour: slot, qtyType, qtyOutput: value,
        colRowId: row.ColRowId, user: getCurrentUser(),
        emplProcId: Number(row.Empl_Proc_Id) || 0,
        colPo: row.PO_NUMBER, detId: row.DetID,
        colLine: parseInt(row.Col_Line, 10) || 0,
      })
      if (res?.status !== 'success') {
        // Rollback ke nilai lama
        setGridValues(p => ({ ...p, [cellKey]: oldValue }))
        alert('Gagal menyimpan: ' + (res?.message || 'Error'))
      }
    } catch {
      setGridValues(p => ({ ...p, [cellKey]: oldValue }))
      alert('Error: Gagal tersambung ke server.')
    } finally {
      setSavingCells(p => ({ ...p, [cellKey]: false }))
    }
  }, [office, selectedDate, getCurrentUser, gridValues])

  // ── Set Operator ───────────────────────────────────────────────────────────
  const [operatorInputs, setOperatorInputs] = useState<Record<number, string>>({})
  const [savingOperatorRow, setSavingOperatorRow] = useState<number | null>(null)

  const handleSaveOperator = useCallback(async (row: FormerOutputRow, rowKey: number, emplNmbr: string) => {
    if (!emplNmbr.trim()) return
    const oldEmplNmbr = row.EMPL_NMBR
    const oldOprName = row.OPR_NAME

    // 1. Optimistic
    setRows(prev => prev.map(
      item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
        ? { ...item, EMPL_NMBR: emplNmbr.trim() }
        : item
    ))

    setSavingOperatorRow(rowKey)
    try {
      const res = await setFormerOutputOperator({
        factory: office, factory2: office,
        workDate: row.Col_WorkDate || selectedDate,
        emplNmbr: emplNmbr.trim(), colRowId: row.ColRowId,
        user: getCurrentUser(), emplProcId: Number(row.Empl_Proc_Id) || 0,
        colPo: row.PO_NUMBER, detId: row.DetID,
        colLine: parseInt(row.Col_Line, 10) || 0,
        splitId: Number(row.SPLITID) || 0,
      })
      if (res?.status === 'success') {
        onRefresh()
      } else {
        // 2. Gagal — rollback
        setRows(prev => prev.map(
          item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
            ? { ...item, EMPL_NMBR: oldEmplNmbr, OPR_NAME: oldOprName }
            : item
        ))
        setOperatorInputs(p => ({ ...p, [rowKey]: oldEmplNmbr ?? '' }))
        alert('Gagal simpan operator: ' + (res?.message || 'Error'))
      }
    } catch {
      setRows(prev => prev.map(
        item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
          ? { ...item, EMPL_NMBR: oldEmplNmbr, OPR_NAME: oldOprName }
          : item
      ))
      setOperatorInputs(p => ({ ...p, [rowKey]: oldEmplNmbr ?? '' }))
      alert('Error: Gagal tersambung ke server.')
    } finally {
      setSavingOperatorRow(null)
    }
  }, [office, selectedDate, getCurrentUser, onRefresh])

  // ── Machine List (untuk dropdown NOMACHINE) ────────────────────────────────
  const [machineList, setMachineList] = useState<string[]>([])

  useEffect(() => {
    if (!office) return
    getMachineList(office)
      .then(res => setMachineList(res?.data || []))
      .catch(() => setMachineList([]))
  }, [office])

  // State lokal untuk nilai NOMACHINE yang sedang diedit per row
  const [machineInputs, setMachineInputs] = useState<Record<number, string>>({})
  const [savingMachineRow, setSavingMachineRow] = useState<number | null>(null)

  const handleSaveMachine = useCallback(async (row: FormerOutputRow, rowKey: number, value: string) => {
    if (!value || value === (row.NOMACHINE ?? '')) return
    const oldValue = row.NOMACHINE

    // 1. Optimistic — update rows duluan, cell langsung berubah
    setRows(prev => prev.map(
      item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
        ? { ...item, NOMACHINE: value }
        : item
    ))

    setSavingMachineRow(rowKey)
    try {
      const res = await updateFormerOutputField({
        factory: office,
        factory2: office,
        workDate: row.Col_WorkDate || selectedDate,
        colRowId: row.ColRowId,
        field: 'NOMACHINE',
        value,
        user: getCurrentUser(),
        emplProcId: Number(row.Empl_Proc_Id) || 0,
        splitId: Number(row.SPLITID) || 0,
      })
      if (res?.status !== 'success') {
        // 2. Gagal — rollback
        setRows(prev => prev.map(
          item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
            ? { ...item, NOMACHINE: oldValue }
            : item
        ))
        setMachineInputs(p => ({ ...p, [rowKey]: oldValue ?? '' }))
        alert('Gagal update mesin: ' + (res?.message || 'Error'))
      }
    } catch {
      setRows(prev => prev.map(
        item => (item.Empl_Proc_Id ?? item.ColRowId) === rowKey
          ? { ...item, NOMACHINE: oldValue }
          : item
      ))
      setMachineInputs(p => ({ ...p, [rowKey]: oldValue ?? '' }))
      alert('Error: Gagal tersambung ke server.')
    } finally {
      setSavingMachineRow(null)
    }
  }, [office, selectedDate, getCurrentUser])

  // ── Copy Recording ─────────────────────────────────────────────────────────
  const [isCopying, setIsCopying] = useState(false)

  const handleCopyRecording = useCallback(async () => {
    if (!window.confirm(`Copy seluruh data recording untuk ${office} tanggal ${selectedDate}?`)) return
    setIsCopying(true)
    try {
      const res = await copyFormerOutputRecording(office, selectedDate, getCurrentUser())
      if (res?.status === 'success') { alert('Sukses: ' + res.message); onRefresh() }
      else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsCopying(false) }
  }, [office, selectedDate, getCurrentUser, onRefresh])

  // ── Delete All ─────────────────────────────────────────────────────────────
  const [isDeletingAll, setIsDeletingAll] = useState(false)

  const handleDeleteAll = useCallback(async () => {
    if (selectedRowKeys.size === 0) {
      alert('Pilih minimal satu baris terlebih dahulu.')
      return
    }
    if (!window.confirm(`Hapus SEMUA data terkait untuk ${selectedRowKeys.size} baris terpilih? Tindakan ini tidak bisa dibatalkan.`)) return

    const items = searchedRows
      .filter((r, i) => selectedRowKeys.has(r.Empl_Proc_Id ?? r.ColRowId ?? i))
      .map(r => ({
        colRowId: r.ColRowId,
        colLine: parseInt(r.Col_Line, 10) || 0,
        prodId: Number(r.Empl_Proc_Id) || 0,
      }))

    setIsDeletingAll(true)
    try {
      const res = await deleteAllFormerOutputRecording(items, selectedDate, office)
      if (res?.status === 'success') {
        alert('Sukses: ' + res.message)
        setSelectedRowKeys(new Set())
        onRefresh()
      } else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsDeletingAll(false) }
  }, [selectedRowKeys, searchedRows, selectedDate, office, onRefresh])

  // ── Context Menu ───────────────────────────────────────────────────────────
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null)
  const [isContextLoading, setIsContextLoading] = useState(false)
  const [destinationFactory, setDestinationFactory] = useState('YONGJIN 3')
  const closeContextMenu = useCallback(() => setContextMenu(null), [])

  useEffect(() => {
    if (!contextMenu) return
    const close = () => closeContextMenu()
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [contextMenu, closeContextMenu])

  const handleRowContextMenu = useCallback((e: React.MouseEvent, row: FormerOutputRow, rowKey: number) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, row, rowKey })
  }, [])

  // ── Context Actions ────────────────────────────────────────────────────────

  // Split Qty
  const handleSplitQty = useCallback(async (row: FormerOutputRow) => {
    closeContextMenu()
    if (!window.confirm(`Split qty untuk baris ini (Module Part: ${row.Part || '-'})?`)) return
    setIsContextLoading(true)
    try {
      const res = await splitFormerOutputQty({
        factory: office, factory2: office,
        workDate: row.Col_WorkDate || selectedDate,
        colRowId: row.ColRowId, modulePart: row.Part || '', user: getCurrentUser(),
      })
      if (res?.status === 'success') { alert('Sukses: ' + res.message); onRefresh() }
      else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsContextLoading(false) }
  }, [office, selectedDate, getCurrentUser, onRefresh, closeContextMenu])

  // Reset
  const handleReset = useCallback(async (row: FormerOutputRow) => {
    closeContextMenu()
    if (!window.confirm(`Reset operator & in/out untuk baris ini?`)) return
    setIsContextLoading(true)
    try {
      const res = await resetFormerOutputRow(
        office,
        row.ColRowId,
        row.Col_WorkDate || selectedDate,
        parseInt(row.Col_Line, 10) || 0,
        Number(row.Empl_Proc_Id) || 0,
      )
      if (res?.status === 'success') { alert('Sukses: Data berhasil di-reset.'); onRefresh() }
      else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsContextLoading(false) }
  }, [office, selectedDate, onRefresh, closeContextMenu])

  // Delete selected rows (NOT ALL)
  const handleDeleteSelected = useCallback(async (row: FormerOutputRow, rowKey: number) => {
    closeContextMenu()

    // Kalau ada multi-select aktif, hapus semua yang dipilih; kalau tidak, hapus row ini saja
    const targetRows = selectedRowKeys.size > 0
      ? searchedRows.filter((r, i) => selectedRowKeys.has(r.Empl_Proc_Id ?? r.ColRowId ?? i))
      : [row]

    if (!window.confirm(`Hapus ${targetRows.length} baris data hari ini?`)) return

    const items = targetRows.map(r => ({
      colRowId: r.ColRowId,
      colLine: parseInt(r.Col_Line, 10) || 0,
      prodId: Number(r.Empl_Proc_Id) || 0,
    }))

    setIsContextLoading(true)
    try {
      const res = await deleteFormerOutputRows(items, row.Col_WorkDate || selectedDate, office)
      if (res?.status === 'success') {
        alert('Sukses: Data berhasil dihapus.')
        setSelectedRowKeys(new Set())
        onRefresh()
      } else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsContextLoading(false) }
  }, [selectedRowKeys, searchedRows, selectedDate, office, onRefresh, closeContextMenu])

  // Finish
  const handleFinish = useCallback(async (row: FormerOutputRow) => {
    closeContextMenu()
    if (!window.confirm(`Tandai baris ini sebagai Finish?`)) return
    setIsContextLoading(true)
    try {
      const res = await finishFormerOutputRow({
        factory: office,
        style: row.Col_Style || '',
        fileNo: row.Col_FileNo || '',
        colRowId: row.ColRowId,
        lineName: row.NOMACHINE || '',
        part: row.Part || '',
      })
      if (res?.status === 'success') { alert('Sukses: ' + res.message); onRefresh() }
      else alert('Gagal: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsContextLoading(false) }
  }, [office, onRefresh, closeContextMenu])
  
  const handleExport = useCallback(async () => {
    if (searchedRows.length === 0) { alert('Tidak ada data untuk diekspor.'); return }
    setIsExporting(true)
    try {
      await exportRecordingToXLSX(searchedRows, FORMER_OUTPUT_HOUR_SLOTS, `Recording_${office}_${selectedDate}`)
    } catch (e) {
      console.error(e)
      alert('Error: Gagal export Excel.')
    } finally {
      setIsExporting(false)
    }
  }, [searchedRows])

  const [moveFactoryModal, setMoveFactoryModal] = useState<{
    open: boolean
    row: FormerOutputRow | null
  }>({
    open: false,
    row: null,
  })

  const handleMoveFactory = useCallback(
    async (
      row: FormerOutputRow,
      type: 'All' | 'Today',
      factory : string
    ) => {
      closeContextMenu()

      setIsContextLoading(true)

      try {
        const res = await MoveFactoryFormerOutput({
          factory: office,
          factory2: factory,
          workDate: row.Col_WorkDate || selectedDate,
          prodid: row.Empl_Proc_Id || 0,
          type,
        })

        if (res?.status === 'success') {
          alert('Sukses: ' + res.message)
          onRefresh()
        } else {
          alert('Gagal: ' + (res?.message || 'Error'))
        }
      } catch {
        alert('Error: Gagal tersambung ke server.')
      } finally {
        setIsContextLoading(false)
      }
    },
    [office, selectedDate, onRefresh, closeContextMenu]
  )


  // ── Modal Add Recording ────────────────────────────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalForm, setModalForm] = useState({ factory: '', date: '', machineLine: '', shift: 'DAY' })
  const [monitoringData, setMonitoringData] = useState<any[]>([])
  const [isDataLoading, setIsDataLoading] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([])
  const [modalSearch, setModalSearch] = useState('')

  const openInputModal = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedRowIds([])
    setMonitoringData([])
    setModalSearch('')
    setModalForm({ factory: office, date: selectedDate, machineLine: '', shift: 'DAY' })
    setIsModalOpen(true)
  }, [office, selectedDate])

  // Fetch monitoring data saat modal dibuka
  useEffect(() => {
    if (!isModalOpen || !modalForm.factory) return
    const fetch = async () => {
      setIsDataLoading(true)
      try {
        const res = await viewFormerOutputMonitoring(modalForm.factory, '')
        setMonitoringData(res?.data || [])
      } catch { console.error('Error fetching monitoring data') }
      finally { setIsDataLoading(false) }
    }
    fetch()
  }, [isModalOpen, modalForm.factory])

  // Filter modal data di client
  const filteredModalData = useMemo(() => {
    if (!modalSearch) return monitoringData
    const q = modalSearch.toLowerCase()
    return monitoringData.filter((item: any) =>
      [item.Col_GroupNo, item.STYLE, item.Col_PO]
        .some(v => String(v ?? '').toLowerCase().includes(q))
    )
  }, [monitoringData, modalSearch])

  const handleSyncMonitoring = useCallback(async () => {
    setIsSyncing(true)
    try {
      const res = await syncFormerOutputMonitoring(modalForm.factory, getCurrentUser())
      if (res?.status === 'success') {
        // Refresh data monitoring setelah sync
        const res2 = await viewFormerOutputMonitoring(modalForm.factory, '')
        setMonitoringData(res2?.data || [])
      } else alert('Gagal sinkronisasi: ' + (res?.message || 'Error'))
    } catch { alert('Error: Gagal sinkronisasi monitoring.') }
    finally { setIsSyncing(false) }
  }, [modalForm.factory, getCurrentUser])

  const handleCheckboxModal = useCallback((id: string) => {
    setSelectedRowIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }, [])

  const handleSelectAllModal = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedRowIds(e.target.checked ? filteredModalData.map((item: any) => String(item.ColRowId)) : [])
  }, [filteredModalData])

  const handleSaveModal = useCallback(async () => {
    if (selectedRowIds.length === 0) return
    setIsSaving(true)
    try {
      const res = await addFormerOutputRecording(
        modalForm.factory,
        modalForm.date,
        selectedRowIds,
        getCurrentUser(),
        modalForm.factory
      )
      if (res?.status === 'success') {
        alert('Sukses: ' + res.message)
        setIsModalOpen(false)
        onRefresh()
      } else alert('Gagal: ' + (res?.message || 'Terjadi kesalahan sistem.'))
    } catch { alert('Error: Gagal tersambung ke server.') }
    finally { setIsSaving(false) }
  }, [modalForm, selectedRowIds, getCurrentUser, onRefresh])

  // ── Virtual Scrolling setup ─────────────────────────────────────────────────
  const topScrollRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [realTableWidth, setRealTableWidth] = useState<number>(2500);
  // Sinkronisasi lebar riil tabel ke scrollbar atas saat komponen dimuat atau data berubah
  useEffect(() => {
    if (tableRef.current) {
      // Gunakan ResizeObserver untuk memantau perubahan ukuran tabel secara dinamis
      const observer = new ResizeObserver((entries) => {
        for (let entry of entries) {
          setRealTableWidth(entry.contentRect.width);
        }
      });
      observer.observe(tableRef.current);
      return () => observer.disconnect();
    }
  }, [searchedRows, FORMER_OUTPUT_HOUR_SLOTS]);

  // Fungsi sinkronisasi scroll dua arah (Tetap sama)
  const handleTopScroll = () => {
    if (topScrollRef.current && scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    }
  };

  const handleTableScroll = () => {
    if (topScrollRef.current && scrollContainerRef.current) {
      topScrollRef.current.scrollLeft = scrollContainerRef.current.scrollLeft;
    }
  };
  // const baseStaticWidth = 2260;
  // const dynamicHoursWidth = (FORMER_OUTPUT_HOUR_SLOTS?.length || 0) * 120;
  //const totalTableWidth = baseStaticWidth + dynamicHoursWidth;
  const virtualizer = useVirtualizer({
    count: sortedRows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10, // render 10 row ekstra di luar viewport supaya scroll smooth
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

  const handleTableKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!activeCell) return
    const target = e.target as HTMLElement
    const isField = target.tagName === 'INPUT' || target.tagName === 'SELECT'
    if (!isField) return

    const colIndex = EDITABLE_COLUMNS.findIndex(c => c.key === activeCell.colKey)
    if (colIndex === -1) return

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        focusCell(activeCell.rowIndex + 1, activeCell.colKey)
        break
      case 'ArrowUp':
        e.preventDefault()
        focusCell(activeCell.rowIndex - 1, activeCell.colKey)
        break
      case 'ArrowRight': {
        const input = target as HTMLInputElement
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
        target.blur()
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
  }, [activeCell, focusCell])

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return <TableSkeleton rows={10} cols={8} showToolbar />
  }

  // const STICKY_COLS = [
  //   { key: 'checkbox',  width: 30  },
  //   { key: 'assembly',  width: 110 },
  //   { key: 'machine',   width: 120 },
  //   { key: 'part',      width: 316  },
  //   { key: 'nik',       width: 110 },
  //   { key: 'oprname',   width: 176 },
  //   { key: 'fileno',    width: 102  },
  //   { key: 'style',     width: 91  },
  // ] as const

  // const STICKY_LEFT = STICKY_COLS.reduce<Record<string, number>>((acc, col, i) => {
  //   acc[col.key] = i === 0 ? 0 : acc[STICKY_COLS[i - 1].key] + STICKY_COLS[i - 1].width
  //   return acc
  // }, {})
  // ─────────────────────────────────────────────────────────────────────────────

  interface ColumnConfig {
    key: string
    kind: 'machine-select' | 'operator-text' | 'slot-number'
    slot?: string
    ioType?: 'IN' | 'OUT'
  }

  const EDITABLE_COLUMNS: ColumnConfig[] = [
    { key: 'NOMACHINE', kind: 'machine-select' },
    { key: 'EMPL_NMBR', kind: 'operator-text' },
    ...FORMER_OUTPUT_HOUR_SLOTS.flatMap(slot => [
      { key: `${slot}_IN`, kind: 'slot-number' as const, slot, ioType: 'IN' as const },
      { key: `${slot}_OUT`, kind: 'slot-number' as const, slot, ioType: 'OUT' as const },
    ]),
  ]

  const parsePastedValue = (col: ColumnConfig, raw: string): any => {
    const value = raw.trim()
    if (col.kind === 'slot-number') {
      const n = Number(value.replace(',', '.'))
      return isNaN(n) ? undefined : n
    }
    if (col.kind === 'machine-select') {
      return machineList.find(m => m.toLowerCase() === value.toLowerCase())
    }
    return value // operator-text
  }

  const handleTablePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (!activeCell) return
    const text = e.clipboardData.getData('text/plain')
    if (!text) return

    const textRows = text.replace(/\r/g, '').split('\n')
    if (textRows[textRows.length - 1] === '') textRows.pop()
    const grid = textRows.map(row => row.split('\t'))
    if (grid.length === 1 && grid[0].length === 1) return

    e.preventDefault()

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
        const parsed = parsePastedValue(col, rawValue)
        if (parsed === undefined) return

        if (col.kind === 'machine-select') {
          setMachineInputs(p => ({ ...p, [rowKey]: parsed }))
          handleSaveMachine(targetRow, rowKey, parsed)
        } else if (col.kind === 'operator-text') {
          setOperatorInputs(p => ({ ...p, [rowKey]: parsed }))
          handleSaveOperator(targetRow, rowKey, parsed)
        } else if (col.kind === 'slot-number' && col.slot && col.ioType) {
          handleSaveCell(targetRow, rowKey, col.slot, col.ioType, parsed)
        }
      })
    })
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

      {/* ── TOOLBAR BAR 1: Action Buttons ────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-slate-800 flex gap-3 items-center flex-wrap">

        <button
          onClick={openInputModal}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-800 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
        >
          <PlusCircle className="w-4 h-4" /> Add Recording
        </button>

        <button
          onClick={handleCopyRecording}
          disabled={isCopying}
          className="flex items-center gap-2 bg-sky-600 hover:bg-sky-800 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
        >
          {isCopying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
          {isCopying ? 'Copying...' : 'Copy Recording'}
        </button>

        <button
          onClick={handleDeleteAll}
          disabled={isDeletingAll || selectedRowKeys.size === 0}
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
          title={selectedRowKeys.size === 0 ? 'Pilih baris terlebih dahulu' : `Delete ALL data untuk ${selectedRowKeys.size} baris terpilih`}
        >
          {isDeletingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          {isDeletingAll ? 'Deleting...' : `Delete All Date ${selectedRowKeys.size > 0 ? ` (${selectedRowKeys.size})` : ''}`}
        </button>

        <button
          onClick={handleExport}
          disabled={isExporting || searchedRows.length === 0}
          className="flex items-center gap-2 bg-lime-600 hover:bg-lime-800 disabled:bg-slate-700 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
        >
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileIcon className="w-4 h-4" />}
          Export
        </button>

        {selectedRowKeys.size > 0 && (
          <span className="ml-auto text-xs text-amber-400 font-medium bg-amber-900/30 border border-amber-700/50 px-2.5 py-1 rounded-full">
            {selectedRowKeys.size} baris dipilih
          </span>
        )}

      </div>

      {/* ── TOOLBAR BAR 2: Search & Filters ──────────────────────────────────── */}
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
          <Select
            styles={selectStyles} isMulti isClearable placeholder="Filter Machine..."
            options={machineOptions}
            value={machineOptions.filter(o => filters.machine?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, machine: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>

        <div className="min-w-[220px]">
          <Select
            styles={selectStyles} isMulti isClearable placeholder="Filter Line..."
            options={lineOptions}
            value={lineOptions.filter(o => filters.line?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, line: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>

        <div className="min-w-[320px]">
          <Select
            styles={selectStyles} isMulti isClearable placeholder="Filter Part..."
            options={partOptions}
            value={partOptions.filter(o => filters.part?.includes(o.value))}
            onChange={sel => setFilters((f: any) => ({ ...f, part: sel ? sel.map((s: any) => s.value) : undefined }))}
          />
        </div>

        <span className="ml-auto text-xs text-slate-400">
          {searchedRows.length} baris
        </span>

      </div>

      {/* ── TABLE (Virtual Scrolling) ─────────────────────────────────────────── */}
      <div className="w-full flex flex-col bg-slate-900 rounded-lg border border-slate-800">
        {/* --- 1. SCROLLBAR HORIZONTAL ATAS (Otomatis Aktif & Lebar Presisi) --- */}
        {searchedRows.length > 0 && (
          <div 
            ref={topScrollRef}
            onScroll={handleTopScroll}
            className="overflow-x-auto overflow-y-hidden w-full h-2.5 border-b border-slate-800 bg-slate-950 custom-scrollbar"
          >
            {/* Lebar div bagian dalam dikunci menggunakan state realTableWidth */}
            <div style={{ width: `${realTableWidth}px` }} className="h-full"></div>
          </div>
        )}

        {/* --- 2. KONTAINER UTAMA TABEL (SCROLLBAR BAWAH) --- */}
        <div 
          ref={scrollContainerRef} 
          onPaste={handleTablePaste} 
          onKeyDown={handleTableKeyDown}
          onScroll={handleTableScroll}
          tabIndex={-1} 
          className="max-h-[calc(100vh-280px)] overflow-auto custom-scrollbar"
        >
          <table ref={tableRef} className="w-max table-fixed text-xs whitespace-nowrap border-separate border-spacing-0">
            {searchedRows.length === 0 ? (
              <tbody className='w-full'>
                <tr>
                  <td colSpan={totalColSpan} className="py-10 text-center text-slate-500">
                    Tidak ada data untuk filter saat ini.
                  </td>
                </tr>
              </tbody>
            ) : (
              <>
                <thead className="sticky top-0 z-40 text-center text-slate-200">
                  {/* ROW 1: Header Utama */}
                  <tr>
                    <th rowSpan={2} onClick={toggleSelectAll} className="sticky left-0 top-0 z-50 px-2 py-2 border-b border-r border-slate-700 bg-slate-700 cursor-pointer w-[40px] min-w-[40px] text-slate-300 hover:bg-slate-600">
                      {selectedRowKeys.size > 0 && selectedRowKeys.size === searchedRows.length ? <CheckSquare className="w-3.5 h-3.5 inline text-sky-400" /> : <Square className="w-3.5 h-3.5 inline" />}
                    </th>
                    <th onClick={() => handleSort('NAMELINE')} rowSpan={2} className="sticky left-[40px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[85px] min-w-[85px]">ASSEMBLY<br/>LINE {renderSortIcon('NAMELINE')}</th>
                    <th onClick={() => handleSort('NOMACHINE')} rowSpan={2} className="sticky left-[125px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 w-[120px] min-w-[120px]">MACHINE {renderSortIcon('NOMACHINE')}</th>
                    <th onClick={() => handleSort('Part')} rowSpan={2} className="sticky left-[245px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[100px] min-w-[100px]">PART {renderSortIcon('Part')}</th>
                    <th onClick={() => handleSort('EMPL_NMBR')} rowSpan={2} className="sticky left-[445px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 w-[100px] min-w-[100px]">NIK {renderSortIcon('EMPL_NMBR')}</th>
                    <th onClick={() => handleSort('OPR_NAME')} rowSpan={2} className="sticky left-[545px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-orange-200 text-slate-800 shadow-[4px_0_6px_-2px_rgba(0,0,0,0.5)] w-[180px] min-w-[180px]">OPR NAME {renderSortIcon('OPR_NAME')}</th>
                    <th onClick={() => handleSort('Col_Style')} rowSpan={2} className="sticky left-[725px] top-0 z-50 px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[140px] min-w-[140px]">STYLE# {renderSortIcon('Col_Style')}</th>
                    {/* Kolom Biasa (Bebas Bergerak) */}
                    <th onClick={() => handleSort('Col_FileNo')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[110px] min-w-[110px]">FILE NO {renderSortIcon('Col_FileNo')}</th>
                    <th onClick={() => handleSort('Col_Color')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[120px] min-w-[120px]">COLOR {renderSortIcon('Col_Color')}</th>
                    <th onClick={() => handleSort('Col_OrderQty')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[95px] min-w-[95px]">ORDER QTY {renderSortIcon('Col_OrderQty')}</th>
                    <th onClick={() => handleSort('Col_ProdQty')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[95px] min-w-[95px]">PROD QTY {renderSortIcon('Col_ProdQty')}</th>
                    <th onClick={() => handleSort('Col_1DayTarget')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[110px] min-w-[110px]">1 DAY TARGET {renderSortIcon('Col_1DayTarget')}</th>
                    <th onClick={() => handleSort('Col_Type')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[100px] min-w-[100px]">ITEM {renderSortIcon('Col_Type')}</th>
                    <th onClick={() => handleSort('Col_Schedule')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[110px] min-w-[110px]">SCHEDULE {renderSortIcon('Col_Schedule')}</th>
                    <th onClick={() => handleSort('SEWER')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[80px] min-w-[80px]">SEWER {renderSortIcon('SEWER')}</th>
                    <th onClick={() => handleSort('HELPER')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[80px] min-w-[80px]">HELPER {renderSortIcon('HELPER')}</th>
                    <th onClick={() => handleSort('Col_WorkHour')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[95px] min-w-[95px]">WORK HOUR {renderSortIcon('Col_WorkHour')}</th>
                    <th onClick={() => handleSort('TIMESMV')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[90px] min-w-[90px]">TIME SMV {renderSortIcon('TIMESMV')}</th>
                    <th onClick={() => handleSort('Part')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[100px] min-w-[100px]">PART {renderSortIcon('Part')}</th>
                    
                    {/* SLOTS JAM */}
                    {FORMER_OUTPUT_HOUR_SLOTS.map(slot => (
                      <th key={slot} colSpan={2} className="px-2 py-1 border-b border-r border-slate-700 bg-slate-800 font-bold text-sky-400 w-[120px] min-w-[120px]">
                        {slot}
                      </th>
                    ))}
                    
                    <th rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-sky-200 text-slate-800 w-[100px] min-w-[100px]">INPUT TODAY</th>
                    <th rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-sky-200 text-slate-800 w-[110px] min-w-[110px]">OUTPUT TODAY</th>
                    <th onClick={() => handleSort('TotalInput')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[110px] min-w-[110px]">TOTAL INPUT {renderSortIcon('TotalInput')}</th>
                    <th onClick={() => handleSort('TotalOutputSew')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[140px] min-w-[140px]">TOTAL OUTPUT SEW {renderSortIcon('TotalOutputSew')}</th>
                    <th rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-amber-200 text-slate-800 w-[90px] min-w-[90px]">BALANCE </th>
                    <th onClick={() => handleSort('PO_NUMBER')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[130px] min-w-[130px]">PO NUMBER {renderSortIcon('PO_NUMBER')}</th>
                    <th onClick={() => handleSort('DetID')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[80px] min-w-[80px]">DET ID {renderSortIcon('DetID')}</th>
                    <th onClick={() => handleSort('ColRowId')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[90px] min-w-[90px]">ROWKEY {renderSortIcon('ColRowId')}</th>
                    <th onClick={() => handleSort('Col_GroupNo')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[100px] min-w-[100px]">AUTO NO {renderSortIcon('Col_GroupNo')}</th>
                    <th onClick={() => handleSort('SPLITID')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[90px] min-w-[90px]">SPLIT ID {renderSortIcon('SPLITID')} </th>
                    <th onClick={() => handleSort('Empl_Proc_Id')} rowSpan={2} className="px-3 py-2 border-b border-r border-slate-700 bg-slate-300 text-slate-800 w-[100px] min-w-[100px]">PROC ID {renderSortIcon('Empl_Proc_Id')}</th>
                  </tr>
                  
                  {/* ROW 2: Sub-header IN/OUT (Harus disembunyikan/dikosongkan 6 kolom pertama karena sudah di-rowSpan={2}) */}
                  <tr>
                    {FORMER_OUTPUT_HOUR_SLOTS.map(slot => (
                      <React.Fragment key={`sub-${slot}`}>
                        <th className="px-2 py-1 border-b border-r border-slate-700 text-slate-300 w-[60px] min-w-[60px] bg-orange-300/20">IN</th>
                        <th className="px-2 py-1 border-b border-r border-slate-700 text-slate-300 w-[60px] min-w-[60px] bg-orange-300/30">OUT</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>

                <tbody className="bg-slate-900 text-slate-300">
                  {/* Spacer atas Virtualizer */}
                  {virtualItems.length > 0 && virtualItems[0].start > 0 && (
                    <tr><td colSpan={totalColSpan} style={{ height: virtualItems[0].start }} /></tr>
                  )}

                  {virtualItems.map(virtualRow => {
                    const r = sortedRows[virtualRow.index];
                    const rowKey = r.Empl_Proc_Id ?? r.ColRowId ?? virtualRow.index;
                    const isSelected = selectedRowKeys.has(rowKey);
                    
                    // Modifikasi class latar belakang agar sel yang sticky tidak menimpa transparan
                    const stickyBg = isSelected ? 'bg-sky-950' : 'bg-slate-900 group-hover:bg-slate-800';
                    const statusColorClass = getStatusAssColorClass(r.StatusAss);
                    const statusColorClassInput = getStatusAssColorClassInput(r.StatusAss);

                    const inputToday = FORMER_OUTPUT_HOUR_SLOTS.reduce((sum, slot) => {
                      const cellKey = `${rowKey}_${slot}_IN`;
                      const val = gridValues[cellKey] ?? Number(r[`${slot}_IN` as keyof FormerOutputRow] ?? 0);
                      return sum + val;
                    }, 0);

                    const outputToday = FORMER_OUTPUT_HOUR_SLOTS.reduce((sum, slot) => {
                      const cellKey = `${rowKey}_${slot}_OUT`;
                      const val = gridValues[cellKey] ?? Number(r[`${slot}_OUT` as keyof FormerOutputRow] ?? 0);
                      return sum + val;
                    }, 0);
                    
                    const balanceKey = `${r.Col_GroupNo ?? ''}_${r.Part ?? ''}`;
                    const balance = balanceMap.get(balanceKey);
                    const prevRow = virtualRow.index > 0 ? searchedRows[virtualRow.index - 1] : null;
                    const isMachineBreak = prevRow && prevRow.NOMACHINE !== r.NOMACHINE;
                    const topBorderClass = isMachineBreak ? 'border-t-2 border-t-red-500' : 'border-t border-slate-800';
                    return (
                      <tr 
                        key={rowKey} 
                        data-index={virtualRow.index} 
                        ref={virtualizer.measureElement}
                        className="cursor-pointer group" 
                        onContextMenu={e => handleRowContextMenu(e, r, rowKey)}
                      >
                        {/* TD 1 */}
                        <td className={`sticky left-0 z-10 px-2 py-2 text-center border-b border-r border-slate-800 w-[40px] min-w-[40px] ${stickyBg} ${topBorderClass}`} onClick={e => toggleRowSelect(rowKey, e)}>
                          {isSelected ? <CheckSquare className="w-3.5 h-3.5 inline text-sky-400" /> : <Square className="w-3.5 h-3.5 inline text-slate-600 group-hover:text-slate-400" />}
                        </td>

                        {/* TD 2 */}
                        <td className={`${statusColorClass} text-center sticky left-[40px] z-10 px-3 py-2 border-b border-r border-slate-800 w-[85px] min-w-[85px] ${stickyBg} ${topBorderClass}`}>{r.NAMELINE}</td>
                        
                        {/* TD 3 */}
                        <td data-row-index={virtualRow.index} data-col-key="NOMACHINE"
                          className={`${statusColorClassInput} sticky left-[125px] z-10 p-0 border-b border-r bg-orange-200 w-[120px] min-w-[120px] ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'NOMACHINE' ? 'ring-2 ring-sky-500 relative z-20' : 'border-slate-800'}`}
                          onClick={e => { e.stopPropagation(); setActiveCell({ rowIndex: virtualRow.index, colKey: 'NOMACHINE' }) }}
                        >
                          <div className="relative flex items-center w-full">
                            <select
                              value={machineInputs[rowKey] ?? r.NOMACHINE ?? ''}
                              onChange={e => {
                                const val = e.target.value;
                                setMachineInputs(p => ({ ...p, [rowKey]: val }));
                                handleSaveMachine(r, rowKey, val);
                              }}
                              disabled={savingMachineRow === rowKey}
                              className={`${statusColorClassInput} w-full bg-orange-200 text-xs px-2 py-2 focus:outline-none focus:bg-orange-100 disabled:opacity-60 appearance-none cursor-pointer`}
                            >
                              {!r.NOMACHINE && <option value="">— pilih —</option>}
                              {r.NOMACHINE && !machineList.includes(r.NOMACHINE) && <option value={r.NOMACHINE}>{r.NOMACHINE}</option>}
                              {machineList.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                            {savingMachineRow === rowKey ? <Loader2 className="w-3 h-3 animate-spin text-slate-700 absolute right-1.5 pointer-events-none" /> : <span className="absolute right-1.5 text-slate-600 pointer-events-none text-[10px]">▼</span>}
                          </div>
                        </td>

                        {/* TD 4 (PART)*/}
                        <td className={`${statusColorClass} sticky left-[245px] z-10 p-0 border-b border-r border-slate-800 w-[200px] min-w-[200px] max-w-[200px] ${stickyBg} ${topBorderClass}`}>
                          {/* Wrapper div di bawah ini bertugas mengunci teks agar tidak merusak lebar kolom */}
                          <div className="w-[200px] max-w-[200px] px-3 py-2 truncate" title={r.Part ?? '-'}>
                            {r.Part ?? '-'}
                          </div>
                        </td>
                        
                        {/* TD 5 (NIK) */}
                        <td data-row-index={virtualRow.index} data-col-key="EMPL_NMBR"
                          className={`${statusColorClassInput} sticky left-[445px] z-10 p-0 border-b border-r bg-orange-200 w-[100px] min-w-[100px] ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === 'EMPL_NMBR' ? 'ring-2 ring-sky-500 relative z-20' : 'border-slate-800'}`}
                          onClick={e => { e.stopPropagation(); setActiveCell({ rowIndex: virtualRow.index, colKey: 'EMPL_NMBR' }) }}
                        >
                          <div className="relative w-full">
                            <input
                              type="text"
                              value={operatorInputs[rowKey] ?? r.EMPL_NMBR ?? ''}
                              onChange={e => setOperatorInputs(p => ({ ...p, [rowKey]: e.target.value }))}
                              onBlur={e => {
                                const val = e.target.value;
                                if (val !== (r.EMPL_NMBR ?? '')) handleSaveOperator(r, rowKey, val);
                              }}
                              disabled={savingOperatorRow === rowKey}
                              className={`${statusColorClassInput} w-full bg-orange-200 text-xs px-2 py-2 focus:outline-none focus:bg-orange-100 disabled:opacity-60`}
                            />
                            {savingOperatorRow === rowKey && (<Loader2 className="w-3 h-3 animate-spin text-slate-700 absolute right-1 top-1/2 -translate-y-1/2" />)}
                          </div>
                        </td>

                        {/* TD 6 (Freeze OPR NAME + Bayangan Kanan) */}
                        <td className={`${statusColorClassInput} sticky left-[545px] z-10 px-3 py-2 border-b border-r border-slate-800 bg-orange-200 text-xs shadow-[4px_0_6px_-2px_rgba(0,0,0,0.5)] w-[180px] min-w-[180px] ${topBorderClass}`}>{r.OPR_NAME}</td>
                        
                        {/* TD 7 (Freeze Style + Bayangan Kanan) */}
                        <td className={`${statusColorClass} sticky left-[725px] z-10 px-3 py-2 border-b border-r border-slate-800 w-[200px] min-w-[140px] max-w-[140px] ${stickyBg} ${topBorderClass}`}>{r.Col_Style ?? '-'}</td>
                        {/* Kolom Biasa */}
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Col_FileNo ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Col_Color ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.Col_OrderQty}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.Col_ProdQty}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.Col_1DayTarget}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Col_Type ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Col_Schedule ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.SEWER ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.HELPER ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.Col_WorkHour}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.TIMESMV ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Part ?? '-'}</td>

                        {/* Rendering dinamis Kolom Jam Kerja */}
                        {FORMER_OUTPUT_HOUR_SLOTS.map(slot => {
                          const inCellKey = `${rowKey}_${slot}_IN`;
                          const outCellKey = `${rowKey}_${slot}_OUT`;
                          const inValue = gridValues[inCellKey] ?? Number(r[`${slot}_IN` as keyof FormerOutputRow] ?? 0);
                          const outValue = gridValues[outCellKey] ?? Number(r[`${slot}_OUT` as keyof FormerOutputRow] ?? 0);
                          const isSavingIn = savingCells[inCellKey];
                          const isSavingOut = savingCells[outCellKey];
                          const inColKey = `${slot}_IN`;
                          const outColKey = `${slot}_OUT`;

                          return (
                            <React.Fragment key={`${rowKey}-${slot}`}>
                              <td data-row-index={virtualRow.index} data-col-key={inColKey} className={`border-b border-r p-0 bg-orange-300/20 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === inColKey ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}>
                                <div className="relative">
                                  <input type="number" key={`${inCellKey}_${inValue}`} defaultValue={inValue} className="w-full bg-transparent text-center text-white px-1 py-1.5 text-xs focus:outline-none focus:bg-slate-800 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50" onBlur={e => { const val = parseFloat(e.target.value) || 0; if (val !== inValue) handleSaveCell(r, rowKey, slot, 'IN', val) }} disabled={isSavingIn} onClick={e => { e.stopPropagation(); setActiveCell({ rowIndex: virtualRow.index, colKey: inColKey }) }} onFocus={() => setActiveCell({ rowIndex: virtualRow.index, colKey: inColKey })} />
                                  {isSavingIn && <Loader2 className="w-2.5 h-2.5 animate-spin text-sky-400 absolute right-0.5 top-1/2 -translate-y-1/2 pointer-events-none" />}
                                </div>
                              </td>
                              <td data-row-index={virtualRow.index} data-col-key={outColKey} className={`border-b border-r p-0 bg-orange-300/30 ${topBorderClass} ${activeCell?.rowIndex === virtualRow.index && activeCell?.colKey === outColKey ? 'ring-2 ring-sky-500 relative z-10' : 'border-slate-800'}`}>
                                <div className="relative">
                                  <input type="number" key={`${outCellKey}_${outValue}`} defaultValue={outValue} className="w-full bg-transparent text-center text-white px-1 py-1.5 text-xs focus:outline-none focus:bg-slate-800 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50" onBlur={e => { const val = parseFloat(e.target.value) || 0; if (val !== outValue) handleSaveCell(r, rowKey, slot, 'OUT', val) }} disabled={isSavingOut} onClick={e => { e.stopPropagation(); setActiveCell({ rowIndex: virtualRow.index, colKey: outColKey }) }} onFocus={() => setActiveCell({ rowIndex: virtualRow.index, colKey: outColKey })} />
                                  {isSavingOut && <Loader2 className="w-2.5 h-2.5 animate-spin text-sky-400 absolute right-0.5 top-1/2 -translate-y-1/2 pointer-events-none" />}
                                </div>
                              </td>
                            </React.Fragment>
                          );
                        })}

                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800 bg-sky-950/20 text-sky-300 font-medium`}>{inputToday > 0 ? inputToday : '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800 bg-sky-950/20 text-sky-300 font-medium`}>{outputToday > 0 ? outputToday : '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.TotalInput}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800`}>{r.TotalOutputSew}</td>
                        <td className={`px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800 font-medium ${balance !== undefined ? balance > 0 ? 'text-amber-300' : balance < 0 ? 'text-red-400' : 'text-slate-400' : 'text-slate-500'}`}>{balance ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.PO_NUMBER ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800 text-xs`}>{r.DetID}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} text-center border-b border-r border-slate-800 text-xs`}>{r.ColRowId}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Col_GroupNo ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.SPLITID ?? '-'}</td>
                        <td className={`${statusColorClass} px-3 py-2 ${topBorderClass} border-b border-r border-slate-800 text-xs`}>{r.Empl_Proc_Id ?? '-'}</td>
                      </tr>
                    );
                  })}

                  {/* Spacer bawah Virtualizer */}
                  {virtualItems.length > 0 && (() => {
                    const lastItem = virtualItems[virtualItems.length - 1];
                    const totalSize = virtualizer.getTotalSize();
                    const paddingBottom = totalSize - lastItem.end;
                    return paddingBottom > 0 ? <tr><td colSpan={totalColSpan} style={{ height: paddingBottom }} /></tr> : null;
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
          className="fixed z-[9999] bg-slate-800 border border-slate-700 rounded-lg shadow-2xl py-1 min-w-[180px] text-sm"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={e => e.stopPropagation()}
        >
          {/* Split Qty */}
          <button
            onClick={() => handleSplitQty(contextMenu.row)}
            disabled={isContextLoading}
            className="w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-50 flex items-center gap-2"
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5"/>
            {isContextLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span className="w-3.5 h-3.5 inline-block" />}
            Split Qty
          </button>

          <div className="border-t border-slate-700 my-1" />

          {/* Reset */}
          <button
            onClick={() => handleReset(contextMenu.row)}
            disabled={isContextLoading}
            className="w-full text-left px-4 py-2 text-amber-300 hover:bg-slate-700 disabled:opacity-50 flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Operator & In/Out
          </button>

          {/* Finish */}
          <button
            onClick={() => handleFinish(contextMenu.row)}
            disabled={isContextLoading}
            className="w-full text-left px-4 py-2 text-emerald-300 hover:bg-slate-700 disabled:opacity-50 flex items-center gap-2"
          >
            <span className="w-3.5 h-3.5 inline-block text-center leading-none">✓</span>
            Finish
          </button>

          <div className="border-t border-slate-700 my-1" />

          {/* Delete */}
          <button
            onClick={() => handleDeleteSelected(contextMenu.row, contextMenu.rowKey)}
            disabled={isContextLoading}
            className="w-full text-left px-4 py-2 text-red-400 hover:bg-red-950/40 disabled:opacity-50 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {selectedRowKeys.size > 1 ? `Delete ${selectedRowKeys.size} baris` : 'Delete This Data Today'}
          </button>

          {/* Pindah Factory YJ3 */}
          {(office === 'YONGJIN 3' || office === 'YONGJIN 3-1') &&
          <>
            <div className="border-t border-slate-700 my-1" />
            <button
              onClick={() =>
                setMoveFactoryModal({
                  open: true,
                  row : contextMenu.row,
                })
              }
              className="w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-50 flex items-center gap-2"
            >
              <Move3dIcon className="w-3.5 h-3.5" />
              {isContextLoading
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <span className="w-3.5 h-3.5 inline-block" />
              }
              Move Factory
            </button>

            
          </>
          }
          {moveFactoryModal.open && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
              <div className="w-80 rounded-lg bg-slate-800 border border-slate-700 shadow-xl p-5">

                <h2 className="text-lg font-semibold text-white">
                  Move Factory
                </h2>

                <p className="text-sm text-slate-400 mt-2">
                  Pilih jenis perpindahan data.
                </p>

                <div className="mt-4">
                  <label className="block text-sm text-slate-300 mb-2">
                    Destination Factory
                  </label>

                  <select
                    className="w-full rounded-md border border-slate-600 bg-slate-700 px-3 py-2 text-white"
                    value={destinationFactory}
                    onChange={(e) => setDestinationFactory(e.target.value)}
                  >
                    <option value="YONGJIN 3">YONGJIN 3</option>
                    <option value="YONGJIN 3-1">YONGJIN 3-1</option>
                  </select>
                </div>

                <div className="mt-5 space-y-3">

                  <button
                    className="w-full rounded bg-blue-600 hover:bg-blue-700 text-white py-2"
                    onClick={() => {
                      if (!moveFactoryModal.row) return

                      setMoveFactoryModal({
                        open: false,
                        row: null,
                      })

                      handleMoveFactory(moveFactoryModal.row, 'All', destinationFactory)
                    }}
                  >
                    Move All Date
                  </button>

                  <button
                    className="w-full rounded bg-emerald-600 hover:bg-emerald-700 text-white py-2"
                    onClick={() => {
                      if (!moveFactoryModal.row) return

                      setMoveFactoryModal({
                        open: false,
                        row: null,
                      })

                      handleMoveFactory(moveFactoryModal.row, 'Today', destinationFactory)
                    }}
                  >
                    Move Only Today
                  </button>

                  <button
                    className="w-full rounded bg-slate-700 hover:bg-slate-600 text-white py-2"
                    onClick={() =>
                      setMoveFactoryModal({
                        open: false,
                        row: null,
                      })
                    }
                  >
                    Cancel
                  </button>

                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── MODAL ADD RECORDING ───────────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-7xl h-[90vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold text-white">Add Recording — Former Output</h3>
              <button onClick={() => setIsModalOpen(false)} disabled={isSaving} className="text-slate-400 hover:text-white disabled:cursor-not-allowed">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toolbar modal */}
            <div className="px-6 py-4 border-b border-slate-800 shrink-0">
              <div className="grid grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Factory</label>
                  <input type="text" value={modalForm.factory} disabled
                    className="w-full bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-400 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-amber-400 uppercase tracking-wider mb-1.5">Search</label>
                  <div className="relative">
                    <input
                      type="text" placeholder="Search Auto no, style, PO..."
                      value={modalSearch} onChange={e => setModalSearch(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 focus:border-amber-500 rounded-lg pl-3 pr-8 py-1.5 text-sm text-white focus:outline-none placeholder-slate-500"
                    />
                    {modalSearch && (
                      <button onClick={() => setModalSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs">✕</button>
                    )}
                  </div>
                </div>
                <div>
                  <button
                    onClick={handleSyncMonitoring}
                    disabled={isSyncing || isDataLoading || !modalForm.factory}
                    className="w-full py-1.5 px-4 bg-green-800/50 hover:bg-green-700 text-slate-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    {isSyncing ? 'Syncing...' : 'Syncron Monitoring'}
                  </button>
                </div>
              </div>
            </div>

            {/* Tabel monitoring data */}
            <div className="flex-1 overflow-auto">
              {isDataLoading ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
                  <span className="text-sm">Memuat data monitoring...</span>
                </div>
              ) : monitoringData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                  Tidak ada data monitoring. Klik "Syncron Monitoring" untuk memuat data.
                </div>
              ) : (
                <table className="w-full text-xs text-left whitespace-nowrap">
                  <thead className="bg-slate-800/80 text-slate-200 sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5 text-center w-[40px]">
                        <input type="checkbox" className="accent-sky-500 cursor-pointer"
                          onChange={handleSelectAllModal}
                          checked={filteredModalData.length > 0 && selectedRowIds.length === filteredModalData.length}
                        />
                      </th>
                      <th className="px-3 py-2.5">AUTO NO</th>
                      <th className="px-3 py-2.5">MACHINE</th>
                      <th className="px-3 py-2.5">ASSEMBLY LINE</th>
                      <th className="px-3 py-2.5">STYLE</th>
                      <th className="px-3 py-2.5">BUYER</th>
                      <th className="px-3 py-2.5">PO NO</th>
                      <th className="px-3 py-2.5">PART</th>
                      <th className="px-3 py-2.5">SIZE</th>
                      <th className="px-3 py-2.5 text-center">ORDER QTY</th>
                      <th className="px-3 py-2.5 text-center">PROD QTY</th>
                      <th className="px-3 py-2.5">SCHEDULE</th>
                      <th className="px-3 py-2.5">COLROWID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {filteredModalData.length === 0 ? (
                      <tr><td colSpan={12} className="text-center py-10 text-slate-500">Tidak ada data sesuai pencarian.</td></tr>
                    ) : (
                      filteredModalData.map((item: any) => {
                        const idStr = String(item.ColRowId)
                        const isChecked = selectedRowIds.includes(idStr)
                        return (
                          <tr key={idStr}
                            className={`hover:bg-slate-800/40 cursor-pointer ${isChecked ? 'bg-sky-950/20 text-sky-300' : ''}`}
                            onClick={() => handleCheckboxModal(idStr)}
                          >
                            <td className="px-4 py-2 text-center" onClick={e => e.stopPropagation()}>
                              <input type="checkbox" className="accent-sky-500 cursor-pointer"
                                checked={isChecked} onChange={() => handleCheckboxModal(idStr)} />
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-400">{item.Col_GroupNo}</td>
                            <td className="px-3 py-2">{item.Col_LineMachineName || item.TEAM}</td>
                            <td className="px-3 py-2 text-white font-semibold">{item.ASSEMBLY}</td>
                            <td className="px-3 py-2 text-white font-semibold">{item.STYLE}</td>
                            <td className="px-3 py-2 text-white font-semibold">{item.BUYER}</td>
                            <td className="px-3 py-2">{item.Col_PO}</td>
                            <td className="px-3 py-2 text-xs">{item.PART}</td>
                            <td className="px-3 py-2">{item.SIZE}</td>
                            <td className="px-3 py-2">{item["O.QTY"]}</td>
                            <td className="px-3 py-2 text-center font-mono">{item["P.QTY"]}</td>
                            <td className="px-3 py-2 text-center">{item.SCHEDULE}</td>
                            <td className="px-3 py-2 text-center">{item.ColRowId}</td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>

            {/* Footer modal */}
            <div className="px-6 py-3 bg-slate-800/30 border-t border-slate-800 flex justify-between items-center shrink-0">
              <div className="text-xs text-slate-400">
                Showing <b>{filteredModalData.length}</b> / <b>{monitoringData.length}</b> rows
                {selectedRowIds.length > 0 && (
                  <span className="ml-3 text-sky-400">— <b>{selectedRowIds.length}</b> dipilih</span>
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setIsModalOpen(false)} disabled={isSaving}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium disabled:opacity-50">
                  Cancel
                </button>
                <button onClick={handleSaveModal}
                  disabled={selectedRowIds.length === 0 || isSaving}
                  className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${selectedRowIds.length === 0 || isSaving ? 'bg-slate-800 text-slate-600 cursor-not-allowed' : 'bg-sky-600 hover:bg-sky-500 text-white'}`}
                >
                  {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save Data'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FormerOutputTable
