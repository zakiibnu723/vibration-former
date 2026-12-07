import React, { useState, useEffect, useMemo, useRef } from 'react'
import Select from 'react-select'
import { exportButtonSummaryExcel } from './exportButtonSummaryExcel'

import type {
  ButtonSummaryRow,
  ButtonSummaryRow2,
  ButtonSummaryResponse
} from '@/features/ButtonSummary/types/ButtonSummary'

import { X, Loader2, PlusCircle, Trash, MapPinCheckInsideIcon, Download, RotateCcw, Check } from 'lucide-react'
import TableSkeleton from '@/components/ui/TableSkeleton'

import { 
  getButtonSummaryDetail, 
  getWebMonitoringView,
  insertRecordingManual,
  updateRecordingManual,
  checkWebAccess,
  deleteRecordingManual,
  mapScheduleToDevice
} from '@/features/ButtonSummary/api/ButtonSummary'


type Props = {
  rows: ButtonSummaryRow2[] | ButtonSummaryResponse
  outputData?: any
  loading: boolean
  selectedDate: string
  office: string
  onRowClick?: (machine: string) => void
  onRefresh?: () => void
  filters: {
    device?: string
    machine?: string[]
  }
  setFilters: React.Dispatch<React.SetStateAction<any>>
}

const transformApiResponseToRows = (
  response: ButtonSummaryResponse,
  outputData?: any
): ButtonSummaryRow2[] => {
  const rows: ButtonSummaryRow2[] = []

  if (!response.data || response.data.length === 0) {
    if (outputData?.data) {
      outputData.data.forEach((machine: any) => {
        machine.shifts.forEach((shift: any) => {
          rows.push({
            Col_Line: machine.assembly_line || '',
            DEVICE_ID: parseInt(machine.device_id),
            Machine_Name: machine.machine_name,
            STYLE: machine.style || '',
            PART: undefined,
            SHIFT_NAME: shift.shift_name,
            OPERATOR_NIK: shift.operator_nik || '',
            OPERATOR_NAME: shift.operator_name || '',
            QtyManual: shift.qty_manual || 0,
            TOTAL_BUTTON: shift.qty_manual || 0,
            AVG_BUTTON: shift.avg_button || 0,
            TARGET_BUTTON: shift.target_button || 0,
            TARGET_PER_HOUR: shift.target_per_hour || 0,
            ACHIEVEMENT: shift.achievement || 0,
            WORK_STATUS: machine.work_status || 'NO_DATA',
            QTYMANUALINPUT: shift.output_qty_manual || 0,
            ACTUALWORKING: shift.actualworking || 0,
            IDROW: shift.idrow || '',
            OFFICE : shift.office_code || '',
            KETERANGAN : shift.keterangan || '',
            WORKDATE : shift.work_date || '',
            PQTY : shift.prod_qty || 0,
          })
        })
      })
    }
    return rows
  }

  const hasMainApiData = response.total_rows && response.total_rows > 0

  if (!hasMainApiData && outputData?.data) {
    outputData.data.forEach((machine: any) => {
      machine.shifts.forEach((shift: any) => {
        rows.push({
          Col_Line: machine.assembly_line || '',
          DEVICE_ID: parseInt(machine.device_id),
          Machine_Name: machine.machine_name,
          STYLE: machine.style || '',
          PART: undefined,
          SIZE: undefined,
          PQTY : shift.prod_qty || 0,
          PO_NO: undefined,
          SHIFT_NAME: shift.shift_name,
          OPERATOR_NIK: shift.operator_nik || '',
          OPERATOR_NAME: shift.operator_name || '',
          QtyManual: shift.qty_manual || 0,
          TOTAL_BUTTON: shift.qty_manual || 0,
          AVG_BUTTON: shift.avg_button || 0,
          TARGET_BUTTON: shift.target_button || 0,
          TARGET_PER_HOUR: shift.target_per_hour || 0,
          TARGET_BUTTON_SCHEDULE: undefined,
          TARGET_PER_HOUR_SCHEDULE: undefined,
          ACHIEVEMENT: shift.achievement || 0,
          WORK_STATUS: machine.work_status || 'NO_DATA',
          TARGET_BUTTON_ORIGINAL: undefined,
          TARGET_PER_HOUR_ORIGINAL: undefined,
          ACHIEVEMENT_ORIGINAL: undefined,
          QTYMANUALINPUT: shift.output_qty_manual || 0,
          ACTUALWORKING: shift.actualworking || 0,
          IDROW: shift.idrow || '',
          OFFICE : shift.office_code || '',
          KETERANGAN : shift.keterangan || '',
          WORKDATE : shift.work_date || ''
          
        })
      })
    })
    return rows
  }

  const outputMap = new Map<string, any>()
  if (outputData?.data) {
    outputData.data.forEach((machine: any) => {
      machine.shifts.forEach((shift: any) => {
        const key = `${machine.machine_name}_${shift.shift_name}`
        outputMap.set(key, {
          total_button: shift.total_button,
          avg_button: shift.avg_button,
          qty_manual: shift.qty_manual
        })
      })
    })
  }

  response.data.forEach(machine => {
    machine.shifts.forEach(shift => {
      shift.records.forEach(record => {
        const shiftName = record.work_shift === 'DAY' ? 'DAY' : 'NIGHT'
        const key = `${record.line_machine_name}_${shiftName}`
        const outputInfo = outputMap.get(key)

        const manualQty = Number(record.output_qty_manual) || 0
        const effectiveOutput = manualQty > 0 ? manualQty : (record.output_qty || outputInfo?.qty_manual || 0)
        const dailyTarget = Number(record.daily_target) || 0
        const effectivePrd =
          manualQty > 0 && dailyTarget > 0
            ? Number(((manualQty / dailyTarget) * 100).toFixed(1))
            : record.productivity

        rows.push({
          Col_Line: record.line_assembly,
          DEVICE_ID: parseInt(record.line_machine),
          Machine_Name: record.line_machine_name,
          STYLE: record.style_no,
          PART: record.part,
          SIZE: record.size,
          PQTY : record.prod_qty,
          PO_NO: record.po_no,
          SHIFT_NAME: shiftName,
          OPERATOR_NIK: record.raw_data?.EMPL_NMBR || record.operator_id,
          OPERATOR_NAME: record.raw_data?.OPR_NAME || record.operator_name,
          QtyManual: effectiveOutput,
          TOTAL_BUTTON: effectiveOutput,
          AVG_BUTTON: outputInfo?.avg_button ?? (shift.total_output > 0 ? shift.total_output / shift.records.length : 0),
          TARGET_BUTTON: record.daily_target,
          TARGET_PER_HOUR: record.hourly_target,
          TARGET_BUTTON_SCHEDULE: record.daily_target_schedule,
          TARGET_PER_HOUR_SCHEDULE: record.hourly_target_schedule,
          ACHIEVEMENT: effectivePrd,
          WORK_STATUS: record.raw_data?.Status || 'NO_DATA',
          TARGET_BUTTON_ORIGINAL: record.daily_target_original,
          TARGET_PER_HOUR_ORIGINAL: record.hourly_target_original,
          ACHIEVEMENT_ORIGINAL: record.productivity_original,
          QTYMANUALINPUT: record.output_qty_manual || 0,
          ACTUALWORKING: record.actualworking || 0,
          IDROW: record.idrow || '',
          OFFICE : record.office_code || '',
          KETERANGAN : record.keterangan || '',
          WORKDATE : record.work_date || ''
        })
      })
    })
  })

  return rows
}

const ButtonSummaryTable = ({
  rows,
  outputData,
  loading,
  selectedDate,
  office,
  filters,
  setFilters,
  onRowClick,
  onRefresh
}: Props) => {

  const [expandedDevice, setExpandedDevice] = useState<number | null>(null)
  const [detailRows, setDetailRows] = useState<ButtonSummaryRow[]>([])

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalForm, setModalForm] = useState({
    factory: '',
    date: '',
    machineLine: '', 
    shift: 'DAY'
  })
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [monitoringData, setMonitoringData] = useState<any[]>([])
  const [isDataLoading, setIsDataLoading] = useState(false)
  const [selectedAutoNos, setSelectedAutoNos] = useState<string[]>([])
  const [selectedLine, setSelectedLine] = useState<string>('');
  const [selectedShift, setSelectedShift] = useState('');
  const [selectedPanel, setSelectedPanel] = useState('');
  const [isSaving, setIsSaving] = useState(false)
  const [selectedPartFilter, setSelectedPartFilter] = useState<string>("");
  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  
  const [selectedMappingIdRow, setSelectedMappingIdRow] = useState<number | null>(null);
  const [isMappingModalOpen, setIsMappingModalOpen] = useState(false);
  const [mappingForm, setMappingForm] = useState({ factory: '', date: '', machineLine: '' });
  const [mappingStartDate, setMappingStartDate] = useState('');
  const [mappingEndDate, setMappingEndDate] = useState('');
  const [mappingSearchTerm, setMappingSearchTerm] = useState('');
  const [mappingMonitoringData, setMappingMonitoringData] = useState<any[]>([]);
  const [isMappingDataLoading, setIsMappingDataLoading] = useState(false);
  const [isSavingMapping, setIsSavingMapping] = useState(false);
  const [selectedMappingAutoNo, setSelectedMappingAutoNo] = useState<string | null>(null); // single select
  const [selectedMappingPartFilter, setSelectedMappingPartFilter] = useState('');
  const [deletedIds, setDeletedIds] = useState<number[]>([])
  //const colSpan = 24
  const transformedRows = Array.isArray(rows) ? rows : transformApiResponseToRows(rows, outputData)
  const [canEditSchedule, setCanEditSchedule] = useState<boolean>(false);

  useEffect(() => {
    const fetchAccess = async () => {
      let username = 'ADMIN_WEB'; 

      try {
        const sessionData = localStorage.getItem('current_user'); 
        
        if (sessionData) {
          const loggedInUser = JSON.parse(sessionData);
          username = loggedInUser.USER_IDXX || 'ADMIN_WEB';
        }
      } catch (error) {
        console.error("Gagal membaca session user dari localStorage:", error);
      }

      if (office) {
        try {
          const res = await checkWebAccess(office, username);
          
          if (res && res.status === 'success' && res.data && res.data.length > 0) {
            const userAccess = res.data[0];
            const flagSchedule = userAccess.Flag_Schedule ?? userAccess.FLAG_SCHEDULE ?? 0;
            
            setCanEditSchedule(Number(flagSchedule) === 1);
          } else {
            setCanEditSchedule(false);
          }
        } catch (error) {
          console.error("Gagal memuat hak akses via API:", error);
          setCanEditSchedule(false);
        }
      }
    };

    fetchAccess();
  }, [office]);

  const handleExpand = async (deviceId: number) => {
    if (expandedDevice === deviceId) {
      setExpandedDevice(null)
      return
    }

    const data = await getButtonSummaryDetail(office, selectedDate)
    const filtered = data.filter((r: any) => r.DEVICE_ID === deviceId)
    setDetailRows(filtered)
    setExpandedDevice(deviceId)
  }

  const handleLoadData = async () => {
    if (!startDate || !endDate || !modalForm.factory) return
    setIsDataLoading(true)
    try {
      const data = await getWebMonitoringView(modalForm.factory, startDate, endDate)
      setMonitoringData(data)
    } catch (error) {
      console.error("Error fetching monitoring data:", error)
    } finally {
      setIsDataLoading(false)
    }
  }

  useEffect(() => {
    if (!isModalOpen || !startDate || !endDate || !modalForm.factory) return
    handleLoadData()
  }, [isModalOpen, modalForm.factory])

  const openInputModal = (e: React.MouseEvent, defaultLine: string) => {
    e.stopPropagation() 
    setSelectedAutoNos([]) 
    setMonitoringData([])

    const today = new Date()

    const startObj = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate())
    const formattedStart = startObj.toISOString().split('T')[0]

    const endObj = new Date(today.getFullYear(), today.getMonth() + 2, today.getDate())
    const formattedEnd = endObj.toISOString().split('T')[0]

    setStartDate(formattedStart)
    setEndDate(formattedEnd)

    setModalForm({
      factory: office,
      date: selectedDate,
      machineLine: defaultLine,
      shift: 'DAY'
    })
    setIsModalOpen(true)
  }

  const uniqueParts = useMemo(() => {
    const parts = monitoringData
      .map((item: any) => item.Col_Part)
      .filter((part): part is string => !!part); // Memastikan tidak ada data kosong/null
    return Array.from(new Set(parts));
  }, [monitoringData]);

  const filteredMonitoringData = useMemo(() => {
    return monitoringData.filter((item: any) => {
      const poNo = String(item.PO_NO ?? "").toLowerCase();
      const matchesSearch = !searchTerm || poNo.includes(searchTerm.toLowerCase());

      const itemPart = String(item.Col_Part ?? "");
      const matchesPart = !selectedPartFilter || itemPart === selectedPartFilter;

      return matchesSearch && matchesPart;
    });
  }, [monitoringData, searchTerm, selectedPartFilter]);

  const handleCheckboxChange = (colAutoNo: string) => {
    setSelectedAutoNos(prev => 
      prev.includes(colAutoNo) ? prev.filter(id => id !== colAutoNo) : [...prev, colAutoNo]
    )
  }

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allIds = monitoringData.map((item: any) => String(item.Col_AutoNo))
      setSelectedAutoNos(allIds)
    } else {
      setSelectedAutoNos([])
    }
  }

  const handleSaveModal = async () => {
    if (selectedAutoNos.length === 0) return

    setIsSaving(true)
    const commaSeparatedAutoNo = selectedAutoNos.join(',')
    let username = 'ADMIN_WEB'; 

    try {
      const sessionData = localStorage.getItem('current_user'); 
      
      if (sessionData) {
        const loggedInUser = JSON.parse(sessionData);
        username = loggedInUser.USER_IDXX || 'ADMIN_WEB';
      }
    } catch (error) {
      console.error("Gagal membaca session user dari localStorage:", error);
    }
    try {
      const result = await insertRecordingManual({
        factory: modalForm.factory,
        workDate: modalForm.date,
        user: username, 
        line: modalForm.machineLine,
        autoNo: commaSeparatedAutoNo,
        workShift: modalForm.shift
      })

      if (result && result.status === 'success') {
        alert('Success: ' + result.message)
        setIsModalOpen(false)
      } else {
        alert('Failed: ' + (result.message || 'Terjadi kesalahan sistem.'))
      }
    } catch (error) {
      console.error("Error saving recording data:", error)
      alert('Error: Gagal tersambung ke server.')
    } finally {
      setIsSaving(false)
    }
  }

  const openMappingModal = (e: React.MouseEvent, defaultLine: string, idRow: number) => {
      e.stopPropagation()
      setSelectedMappingAutoNo(null)
      setMappingMonitoringData([])
      setSelectedMappingIdRow(idRow)

      const today = new Date()

      const startObj = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate())
      const formattedStart = startObj.toISOString().split('T')[0]

      const endObj = new Date(today.getFullYear(), today.getMonth() + 2, today.getDate())
      const formattedEnd = endObj.toISOString().split('T')[0]

      setMappingStartDate(formattedStart)
      setMappingEndDate(formattedEnd)

      setMappingForm({
        factory: office,
        date: selectedDate,
        machineLine: defaultLine,
      })
      setIsMappingModalOpen(true)
  }

  const handleLoadMappingData = async () => {
    if (!mappingStartDate || !mappingEndDate || !mappingForm.factory) return
    setIsMappingDataLoading(true)
    try {
      const data = await getWebMonitoringView(mappingForm.factory, mappingStartDate, mappingEndDate)
      setMappingMonitoringData(data)
    } catch (error) {
      console.error("Error fetching mapping monitoring data:", error)
    } finally {
      setIsMappingDataLoading(false)
    }
  }
  
  useEffect(() => {
    if (!isMappingModalOpen || !mappingStartDate || !mappingEndDate || !mappingForm.factory) return
    handleLoadMappingData()
  }, [isMappingModalOpen, mappingForm.factory])

  const handleSelectMappingRow = (autoNo: string) => {
    setSelectedMappingAutoNo(prev => (prev === autoNo ? null : autoNo));
  };

  const handleSaveMapping = async () => {
    if (!selectedMappingAutoNo || !selectedMappingIdRow) return;
    const selectedItem = mappingMonitoringData.find(
      (item: any) => String(item.Col_AutoNo) === selectedMappingAutoNo
    );
    if (!selectedItem) return;
    let username = 'ADMIN_WEB'; 

    try {
      const sessionData = localStorage.getItem('current_user'); 
      
      if (sessionData) {
        const loggedInUser = JSON.parse(sessionData);
        username = loggedInUser.USER_IDXX || 'ADMIN_WEB';
      }
    } catch (error) {
      console.error("Gagal membaca session user dari localStorage:", error);
    }
    setIsSavingMapping(true);
    try {
      const result = await mapScheduleToDevice(
        mappingForm.factory,
        mappingForm.date,
        username, 
        selectedItem.Col_AutoNo,
        selectedMappingIdRow
      );

      if (result?.status === 'success') {
        setIsMappingModalOpen(false);
        //await refreshTableData(); // sesuaikan dengan nama fungsi refresh data tabel utama
      } else {
        console.error('Mapping gagal:', result?.message);
      }
    } catch (err) {
      console.error('Gagal menyimpan mapping:', err);
    } finally {
      setIsSavingMapping(false);
    }
  };

  const uniqueMappingParts = useMemo(() => {
    const parts = mappingMonitoringData.map((item: any) => item.Col_Part).filter(Boolean);
    return Array.from(new Set(parts));
  }, [mappingMonitoringData]);

  const filteredMappingData = useMemo(() => {
    return mappingMonitoringData.filter((item: any) => {
      const matchesSearch = mappingSearchTerm
        ? String(item.PO_NO ?? '').toLowerCase().includes(mappingSearchTerm.toLowerCase())
        : true;
      const matchesPart = selectedMappingPartFilter
        ? item.Col_Part === selectedMappingPartFilter
        : true;
      return matchesSearch && matchesPart;
    });
  }, [mappingMonitoringData, mappingSearchTerm, selectedMappingPartFilter]);

  const [savingField, setSavingField] = useState<string | null>(null);
  const [savedField, setSavedField] = useState<string | null>(null);

  const handleFieldUpdate = async (
    office: string,
    idRow: number, 
    column: 'Output_Manual' | 'Col_ActualWorking', 
    newValue: number,
    isManualTable: string 
  ) => {
    const fieldKey = `${idRow}-${column}`;
    setSavingField(fieldKey);
    let updatedBy = 'ADMIN_WEB';
    //console.log(isManualTable)
    try {
      const sessionData = localStorage.getItem('current_user'); 
      if (sessionData) {
        const loggedInUser = JSON.parse(sessionData);
        updatedBy = loggedInUser.USER_IDXX || 'ADMIN_WEB';
      }
    } catch (error) {
      console.error("Gagal membaca session user:", error);
    }

    try {
      const response = await updateRecordingManual({
        factory: office,
        id: idRow,
        column: column,
        value: newValue,
        ket: isManualTable ,
        userUpdate: updatedBy 
      });
      
      if (response && response.status === 'success') {
        console.log(`${column} sukses diupdate oleh ${updatedBy} untuk ID: ${idRow}`);
        setSavedField(fieldKey);
        onRefresh?.();
        setTimeout(() => {
          setSavedField((prev) => (prev === fieldKey ? null : prev));
        }, 2000);
      } else {
        alert('Gagal menyimpan perubahan: ' + response.message);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSavingField((prev) => (prev === fieldKey ? null : prev));
    }
  };

  const handleDeleteRow = async (idRow: number, workDate: string) => {
    const isConfirmed = window.confirm(`Apakah Anda yakin ingin menghapus data dengan ID ${idRow}?`);
    if (!isConfirmed) return;

    try {
      const response = await deleteRecordingManual({
        factory: office,
        id: idRow,
        workDate: workDate 
      });

      if (response && response.status === 'success') {
        alert('Data berhasil dihapus.');
        
        setDeletedIds((prev) => [...prev, idRow]);
        
      } else {
        alert('Gagal menghapus data: ' + response.message);
      }
    } catch (error) {
      console.error("Error deleting row:", error);
      alert('Error: Gagal menghubungi server saat menghapus data.');
    }
  };

  if (loading) {
    return <TableSkeleton rows={10} cols={9} showToolbar />
  }

  const lineOptions = [...new Set(
    transformedRows
      .map((r: ButtonSummaryRow2) => String(r.Col_Line ?? ''))
      .filter(v => v !== '')
  )].sort();

  const ShiftOptions = [...new Set(
    transformedRows
      .map((r: ButtonSummaryRow2) => String(r.SHIFT_NAME ?? ''))
      .filter(v => v !== '')
  )].sort();

  const PanelOptions = [...new Set(
    transformedRows
      .map((r: ButtonSummaryRow2) => String(r.PART ?? ''))
      .filter(v => v !== '')
  )].sort();
  
  const filteredRows = transformedRows.filter((r: ButtonSummaryRow2) => {
    if (filters.device && !String(r.DEVICE_ID).includes(filters.device))
      return false
    if (filters.machine && filters.machine.length > 0 && !filters.machine.includes(r.Machine_Name))
      return false
    return true
  })

  const searchedRows = filteredRows.filter((r: ButtonSummaryRow2) => {
    if (deletedIds.includes(Number(r.IDROW))) return false;

    if (selectedLine && String(r.Col_Line) !== selectedLine)
      return false;

    if (selectedShift && String(r.SHIFT_NAME) !== selectedShift)
      return false;

    if (selectedPanel && String(r.PART) !== selectedPanel)
      return false;

    return true;
  });

  const groupedDataList: any[] = [];
  const groupedMap = new Map<number, any>();

  searchedRows.forEach((row: ButtonSummaryRow2) => {
    const key = row.DEVICE_ID;
    if (!groupedMap.has(key)) {
      const newGroup = {
        idrow: row.IDROW, 
        line: row.Col_Line,
        device: row.DEVICE_ID,
        machine: row.Machine_Name,
        items: [] as ButtonSummaryRow2[]
      };
      groupedMap.set(key, newGroup);
      groupedDataList.push(newGroup);
    }
    groupedMap.get(key).items.push(row);
  });

  const machineOptions = Array.from(
    new Set(transformedRows.map((r: ButtonSummaryRow2) => r.Machine_Name))
  )

  const machineSelectOptions = machineOptions.map((m) => ({
    value: m,
    label: m
  }))

  const selectStyles = {

    control: (base: any) => ({
      ...base,
      backgroundColor: '#1e293b',
      borderColor: '#334155',
      minHeight: '32px',
      boxShadow: 'none'
    }),

    menu: (base: any) => ({
      ...base,
      backgroundColor: '#0f172a',
      zIndex: 9999
    }),

    option: (base: any, state: any) => ({
      ...base,
      backgroundColor: state.isFocused ? '#1e293b' : '#0f172a',
      color: 'white'
    }),

    multiValue: (base: any) => ({
      ...base,
      backgroundColor: '#334155'
    }),

    multiValueLabel: (base: any) => ({
      ...base,
      color: 'white'
    }),

    multiValueRemove: (base: any) => ({
      ...base,
      color: '#cbd5e1',
      ':hover': {
        backgroundColor: '#475569',
        color: 'white'
      }
    }),

    input: (base: any) => ({
      ...base,
      color: 'white'
    }),

    placeholder: (base: any) => ({
      ...base,
      color: '#94a3b8'
    }),

    singleValue: (base: any) => ({
      ...base,
      color: 'white'
    })
  }

  // Fungsi untuk menyinkronkan scroll atas ke bawah
  const handleTopScroll = () => {
    if (topScrollRef.current && tableContainerRef.current) {
      tableContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    }
  };

  // Fungsi untuk menyinkronkan scroll bawah ke atas (jika user menggeser tabel langsung)
  const handleTableScroll = () => {
    if (topScrollRef.current && tableContainerRef.current) {
      topScrollRef.current.scrollLeft = tableContainerRef.current.scrollLeft;
    }
  };

  

  return (
    <div className="bg-[#0F1623] border border-white/[0.07] rounded-2xl overflow-hidden shadow-xl shadow-black/20">
      {/* FILTER BAR */}
      <div className="px-4 py-3.5 border-b border-white/[0.07] bg-slate-900/40 flex flex-wrap gap-3 items-center">
        <button
          onClick={() =>
            exportButtonSummaryExcel(filteredRows as any, `ButtonSummary_${selectedDate}`)
          }
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-semibold text-xs transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Excel</span>
        </button>

        <select
          value={selectedLine}
          onChange={(e) => setSelectedLine(e.target.value)}
          className="h-9 bg-slate-950/70 border border-white/[0.08] hover:border-sky-500/40 focus:border-sky-500 rounded-xl px-3 text-xs text-slate-100 w-40 focus:outline-none transition-colors"
        >
          <option value="" className="bg-slate-900">All Line</option>
          {lineOptions.map((line) => (
            <option key={line} value={line} className="bg-slate-900">
              {line}
            </option>
          ))}
        </select>

        <input
          placeholder="Filter Device ID..."
          value={filters.device || ''}
          onChange={(e) =>
            setFilters((f: any) => ({
              ...f,
              device: e.target.value
            }))
          }
          className="h-9 w-36 bg-slate-950/70 border border-white/[0.08] hover:border-sky-500/40 focus:border-sky-500 rounded-xl px-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
        />

        <div className="min-w-[220px] flex-1 max-w-[300px]">
          <Select
            styles={selectStyles}
            isMulti
            isClearable
            placeholder="Select machine..."
            options={machineSelectOptions}
            value={machineSelectOptions.filter((o) =>
              filters.machine?.includes(o.value)
            )}
            onChange={(selected) =>
              setFilters((f: any) => ({
                ...f,
                machine: selected
                  ? selected.map((s: any) => s.value)
                  : undefined
              }))
            }
          />
        </div>

        <select
          value={selectedShift}
          onChange={(e) => setSelectedShift(e.target.value)}
          className="h-9 bg-slate-950/70 border border-white/[0.08] hover:border-sky-500/40 focus:border-sky-500 rounded-xl px-3 text-xs text-slate-100 w-32 focus:outline-none transition-colors"
        >
          <option value="" className="bg-slate-900">All Shift</option>
          {ShiftOptions.map((shift) => (
            <option key={shift} value={shift} className="bg-slate-900">
              {shift}
            </option>
          ))}
        </select>

        <select
          value={selectedPanel}
          onChange={(e) => setSelectedPanel(e.target.value)}
          className="h-9 bg-slate-950/70 border border-white/[0.08] hover:border-sky-500/40 focus:border-sky-500 rounded-xl px-3 text-xs text-slate-100 w-44 focus:outline-none transition-colors"
        >
          <option value="" className="bg-slate-900">All Panel</option>
          {PanelOptions.map((panel) => (
            <option key={panel} value={panel} className="bg-slate-900">
              {panel}
            </option>
          ))}
        </select>

        {(selectedLine || filters.device || (filters.machine && filters.machine.length > 0) || selectedShift || selectedPanel) && (
          <button
            type="button"
            onClick={() => {
              setSelectedLine('')
              setSelectedShift('')
              setSelectedPanel('')
              setFilters({})
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-white/[0.08] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}

        <div className="ml-auto text-xs text-slate-400 tabular-nums">
          <strong className="text-slate-200">{groupedDataList.length}</strong> machines ·{' '}
          <strong className="text-slate-200">{filteredRows.length}</strong> rows
        </div>
      </div>

      {/* TABLE */}
      <div className="w-full flex flex-col bg-[#090D16]">
        <div 
          ref={topScrollRef}
          onScroll={handleTopScroll}
          className="overflow-x-auto overflow-y-hidden w-full h-3 border-b border-white/[0.05] fallback-scrollbar"
        >
          <div className="h-full w-[3090px]"></div>
        </div>

        <div 
          ref={tableContainerRef}
          onScroll={handleTableScroll}
          className="overflow-auto max-h-[620px] w-full no-scrollbar"
        >
          <table className="table-fixed w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-slate-900/95 backdrop-blur text-slate-300 z-30 border-b border-white/[0.08] text-[11px] uppercase tracking-wider">
              <tr>
                {/* KOLOM FREEZE 1: # (48px, left-0) */}
                <th className="sticky left-0 bg-slate-900 px-2 py-3 text-center w-[48px] z-40">#</th>
                
                {/* KOLOM FREEZE 2: DEVICE (76px, left-[48px]) */}
                <th className="sticky left-[48px] bg-slate-900 px-3 py-3 text-left w-[76px] z-40">DEVICE</th>
                
                {/* KOLOM FREEZE 3: MACHINE (124px, left-[124px]) */}
                <th className="sticky left-[124px] bg-slate-900 px-3 py-3 text-left w-[124px] z-40">MACHINE</th>
                
                {/* KOLOM FREEZE 4: LINE (80px, left-[248px]) */}
                <th className="sticky left-[248px] bg-slate-900 px-3 py-3 text-center w-[80px] z-40">LINE</th>
                
                {/* KOLOM FREEZE 5: STYLE (150px, left-[328px]) */}
                <th className="sticky left-[328px] bg-slate-900 px-3 py-3 text-left w-[150px] z-40 border-r border-white/[0.08]">STYLE</th>
                <th className="px-3 py-3 text-left w-[200px]">PANEL</th>
                <th className="px-3 py-3 text-left w-[200px]">SIZE</th>
                <th className="px-3 py-3 text-right w-[100px]">P.QTY</th>
                <th className="px-3 py-3 text-left w-[150px]">PO NO</th>
                <th className="px-3 py-3 text-center w-[90px]">SHIFT</th>
                <th className="px-3 py-3 text-left w-[140px]">OPERATOR</th>
                <th className="px-3 py-3 text-center w-[125px] bg-sky-500/10 text-sky-300 whitespace-normal leading-tight">OUTPUT MANUAL</th>
                <th className="px-3 py-3 text-center w-[125px] bg-sky-500/10 text-sky-300 whitespace-normal leading-tight">ACTUAL WORKING</th>
                <th className="px-3 py-3 text-right w-[110px] whitespace-normal leading-tight">OUTPUT CB</th>
                <th className="px-3 py-3 text-right w-[100px] whitespace-normal leading-tight">OUTPUT/h</th>
                <th className="px-3 py-3 text-right w-[100px] whitespace-normal leading-tight">TARGET</th>
                <th className="px-3 py-3 text-right w-[100px] whitespace-normal leading-tight">TARGET/h</th>
                <th className="px-3 py-3 text-right w-[110px] whitespace-normal leading-tight">TARGET (SCH)</th>
                <th className="px-3 py-3 text-right w-[110px] whitespace-normal leading-tight">TARGET/h (SCH)</th>
                <th className="px-3 py-3 text-center w-[120px] whitespace-normal leading-tight">PRD (%)</th>
                <th className="px-3 py-3 text-right w-[120px] whitespace-normal leading-tight">TARGET (EST)</th>
                <th className="px-3 py-3 text-right w-[120px] whitespace-normal leading-tight">TARGET/h (EST)</th>
                <th className="px-3 py-3 text-center w-[115px] whitespace-normal leading-tight">STATUS</th>
                <th className="px-3 py-3 text-center w-[80px] whitespace-normal leading-tight">ACTION</th>
                <th className="px-3 py-3 text-center w-[90px] whitespace-normal leading-tight">MAPPING</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.05] text-slate-300">
              {groupedDataList.map((group: any, index: number) => {
                const device = group.device;
                return (
                  <React.Fragment key={device}>
                    {index !== 0 && (
                      <tr>
                        <td colSpan={25} className="h-2 bg-[#090D16]"></td>
                      </tr>
                    )}

                    {group.items.map((r: any, i: number) => (
                      <React.Fragment key={`${device}-${r.SHIFT_NAME}-${i}`}>
                        <tr
                          className="group hover:bg-white/[0.03] bg-[#0F1623]/60 transition-colors cursor-pointer"
                          onClick={() => {
                            handleExpand(r.DEVICE_ID);
                            onRowClick?.(r.Machine_Name);
                          }}
                        >
                          {/* KOLOM YANG TERDAPAT ROWSPAN (HANYA MUNCUL DI BARIS PERTAMA GROUP) */}
                          {i === 0 && (
                            <>
                              {/* FREEZE TD 1: # */}
                              <td rowSpan={group.items.length} className="sticky left-0 bg-[#0F1623] text-center align-middle w-[48px] z-15 group-hover:bg-slate-800/80">
                                <button 
                                  disabled={!canEditSchedule}
                                  onClick={(e) => openInputModal(e, r.Machine_Name)}
                                  className={`text-emerald-400 hover:text-emerald-300 p-1.5 rounded-lg hover:bg-emerald-500/10 transition-colors ${
                                    !canEditSchedule ? 'cursor-not-allowed opacity-40 text-slate-500' : ''
                                  }`}
                                  title="Add Manual Schedule"
                                >
                                  <PlusCircle className="w-4 h-4" />
                                </button>
                              </td>

                              {/* FREEZE TD 2: DEVICE */}
                              <td rowSpan={group.items.length} className="sticky left-[48px] bg-[#0F1623] font-mono font-semibold text-sky-400 w-[76px] px-3 truncate align-middle z-15 group-hover:bg-slate-800/80 tabular-nums">
                                #{device}
                              </td>

                              {/* FREEZE TD 3: MACHINE */}
                              <td rowSpan={group.items.length} className="sticky left-[124px] bg-[#0F1623] font-bold text-white w-[124px] px-3 truncate align-middle z-15 group-hover:bg-slate-800/80">
                                {group.machine}
                              </td>
                            </>
                          )}

                          {/* FREEZE TD 4: LINE */}
                          <td className="sticky left-[248px] bg-[#0F1623] px-3 py-2.5 text-center font-medium text-slate-200 w-[80px] truncate z-15 group-hover:bg-slate-800/80">
                            {r.Col_Line || '—'}
                          </td>

                          {/* FREEZE TD 5: STYLE */}
                          <td className="sticky left-[328px] bg-[#0F1623] px-3 py-2.5 font-semibold text-sky-300 w-[150px] truncate z-15 group-hover:bg-slate-800/80 border-r border-white/[0.08]">
                            {r.STYLE || '—'}
                          </td>

                          <td className="px-3 py-2 text-slate-200 w-[200px] relative group/tooltip">
                            <div className="truncate">{r.PART ?? '-'}</div>
                            {r.PART && (
                              <span className="absolute z-50 hidden group-hover/tooltip:block bg-slate-900 border border-slate-700 text-slate-100 text-xs rounded p-2 top-8 left-3 max-w-[250px] shadow-xl whitespace-normal break-words pointer-events-none">
                                {r.PART}
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-2 text-slate-200 text-xs w-[200px] relative group/tooltip">
                            <div className="truncate">{r.SIZE ?? '-'}</div>
                            {r.SIZE && (
                              <span className="absolute z-50 hidden group-hover/tooltip:block bg-slate-900 border border-slate-700 text-slate-100 text-xs rounded p-2 top-8 left-3 max-w-[250px] shadow-xl whitespace-normal break-words pointer-events-none">
                                {r.SIZE}
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-2 text-slate-200 text-xs w-[200px]">
                            {r.PQTY}
                          </td>

                          <td className="px-3 py-2 text-slate-200 text-xs w-[150px] relative group/tooltip">
                            <div className="truncate">{r.PO_NO ?? '-'}</div>
                            {r.PO_NO && (
                              <span className="absolute z-50 hidden group-hover/tooltip:block bg-slate-900 border border-slate-700 text-slate-100 text-xs rounded p-2 top-8 left-3 max-w-[250px] shadow-xl whitespace-normal break-words pointer-events-none">
                                {r.PO_NO}
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-2 w-[120px] truncate">{r.SHIFT_NAME}</td>
                          
                          <td className="px-3 py-2 w-[120px] relative group/tooltip">
                            <div className="truncate text-xs">{r.OPERATOR_NIK}</div>
                            <div className="truncate text-xs">{r.OPERATOR_NAME}</div>
                            {r.OPERATOR_NAME && (
                              <span className="absolute z-50 hidden group-hover/tooltip:block bg-slate-900 border border-slate-700 text-slate-100 text-xs rounded p-2 top-12 left-3 max-w-[200px] shadow-xl whitespace-normal break-words pointer-events-none">
                                NIK: {r.OPERATOR_NIK}<br />Nama: {r.OPERATOR_NAME}
                              </span>
                            )}
                          </td>

                          <td className="px-2 py-1.5 text-center align-middle bg-sky-500/[0.04] w-[125px]" onClick={(e) => e.stopPropagation()}>
                            <div className="relative inline-flex items-center justify-center">
                              <input 
                                type="number"
                                defaultValue={r.QTYMANUALINPUT ?? 0}
                                disabled={!canEditSchedule} 
                                className={`w-20 bg-slate-950 border rounded-lg px-2 py-1 text-center text-white focus:outline-none font-mono text-xs tabular-nums transition-colors ${
                                  savedField === `${r.IDROW}-Output_Manual`
                                    ? 'border-emerald-400 ring-1 ring-emerald-400/40'
                                    : 'border-white/[0.12] focus:border-sky-500'
                                } ${
                                  !canEditSchedule ? 'cursor-not-allowed opacity-45 bg-slate-900 text-slate-400' : ''
                                }`}
                                onBlur={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  handleFieldUpdate(r.OFFICE, r.IDROW, 'Output_Manual', val, r.KETERANGAN);
                                }}
                              />
                              {savingField === `${r.IDROW}-Output_Manual` && (
                                <Loader2 className="w-3 h-3 text-sky-400 animate-spin absolute -right-4" />
                              )}
                              {savedField === `${r.IDROW}-Output_Manual` && (
                                <Check className="w-3.5 h-3.5 text-emerald-400 absolute -right-4" />
                              )}
                            </div>
                          </td>

                          <td className="px-2 py-1.5 text-center align-middle bg-sky-500/[0.04] w-[125px]" onClick={(e) => e.stopPropagation()}>
                            <div className="relative inline-flex items-center justify-center">
                              <input 
                                type="number"
                                defaultValue={r.ACTUALWORKING ?? 0}
                                disabled={!canEditSchedule} 
                                className={`w-20 bg-slate-950 border rounded-lg px-2 py-1 text-center text-white focus:outline-none font-mono text-xs tabular-nums transition-colors ${
                                  savedField === `${r.IDROW}-Col_ActualWorking`
                                    ? 'border-emerald-400 ring-1 ring-emerald-400/40'
                                    : 'border-white/[0.12] focus:border-sky-500'
                                } ${
                                  !canEditSchedule ? 'cursor-not-allowed opacity-45 bg-slate-900 text-slate-400' : ''
                                }`}
                                onBlur={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  handleFieldUpdate(r.OFFICE, r.IDROW, 'Col_ActualWorking', val, r.KETERANGAN);
                                }}
                              />
                              {savingField === `${r.IDROW}-Col_ActualWorking` && (
                                <Loader2 className="w-3 h-3 text-sky-400 animate-spin absolute -right-4" />
                              )}
                              {savedField === `${r.IDROW}-Col_ActualWorking` && (
                                <Check className="w-3.5 h-3.5 text-emerald-400 absolute -right-4" />
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono font-bold text-white tabular-nums w-[110px]">{r.TOTAL_BUTTON}</td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[100px]">{r.AVG_BUTTON.toFixed(1)}</td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[100px]">{r.TARGET_BUTTON}</td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[100px]">{r.TARGET_PER_HOUR}</td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[110px]">{r.TARGET_BUTTON_SCHEDULE ?? '—'}</td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[110px]">{r.TARGET_PER_HOUR_SCHEDULE ?? '—'}</td>
                          <td className="px-3 py-2.5 text-center align-middle w-[120px]">
                            {(() => {
                              const prd = Number(r.ACHIEVEMENT ?? 0);
                              const badgeColor =
                                prd >= 100
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : prd >= 80
                                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                  : prd > 0
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-slate-800 text-slate-400 border-white/[0.06]';
                              return (
                                <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold font-mono tabular-nums border ${badgeColor}`}>
                                  {prd}%
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[120px]">{r.TARGET_BUTTON_ORIGINAL ?? '—'}</td>
                          <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums w-[120px]">{r.TARGET_PER_HOUR_ORIGINAL ?? '—'}</td>
                          <td className="px-3 py-2.5 text-center align-middle font-medium text-xs w-[115px]">
                            {r.KETERANGAN === 'Otomatis' ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                SCHEDULE
                              </span>
                            ) : r.KETERANGAN === 'Manual' ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                MANUAL
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-400 border border-white/[0.06]">
                                Insert CB
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center align-middle text-white w-[120px]" onClick={(e) => e.stopPropagation()}>
                            {r.KETERANGAN === 'Manual' ? (
                              <button
                                disabled={!canEditSchedule}
                                onClick={() => handleDeleteRow(r.IDROW, r.Col_WorkDate || r.WORKDATE)}
                                className={`p-1.5 rounded transition-colors ${
                                  !canEditSchedule
                                    ? 'text-slate-600 cursor-not-allowed opacity-40'
                                    : 'text-slate-400 hover:text-red-500 hover:bg-red-950/30'
                                }`}
                                title="Delete Data"
                              >
                                <Trash className="w-4 h-4" />
                              </button>
                            ) : r.KETERANGAN === 'Otomatis' ? '' : '-'}
                          </td>

                          <td className="px-3 py-2 text-center align-middle w-[120px]">
                            {r.KETERANGAN === 'Insert From CB' ? (
                              <button 
                                disabled={!canEditSchedule}
                                onClick={(e) => openMappingModal(e, group.machine, r.IDROW)}
                                className={`text-amber-500 hover:text-amber-200 p-1 transition-colors ${
                                  !canEditSchedule ? 'cursor-not-allowed opacity-50 bg-slate-900 text-slate-400' : ''
                                }`}
                              >
                                <MapPinCheckInsideIcon className="w-5 h-5" />
                              </button>
                            ) : ''}
                          </td>
                        </tr>

                        {/* AREA DETAIL EXPAND (SUB-TABLE) */}
                        {expandedDevice === r.DEVICE_ID && i === group.items.length - 1 && (
                          <tr>
                            {/* Mengubah nilai colSpan menjadi total 25 kolom agar sub-tabel memanjang sempurna */}
                            <td colSpan={25} className="bg-slate-950 p-4">
                              <table className="w-full text-xs border border-slate-800">
                                <thead className="bg-slate-800">
                                  <tr>
                                    <th className="px-2 py-1">JAM</th>
                                    <th className="px-2 py-1">BUTTON</th>
                                    <th className="px-2 py-1">VIBRATION</th>
                                    <th className="px-2 py-1">DIFFERENCE</th>
                                    <th className="px-2 py-1">STATUS</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {detailRows.map((d) => (
                                    <tr key={`${d.DEVICE_ID}-${d.JAM}`} className="border-t border-slate-800">
                                      <td className="px-2 py-1 text-center">{d.JAM}</td>
                                      <td className="px-2 py-1 text-center">{d.QTY_BUTTON}</td>
                                      <td className="px-2 py-1 text-center">{d.QTY_VIBRASI}</td>
                                      <td className="px-2 py-1 text-center">{d.DATA_DIFFERENCES}</td>
                                      <td className="px-2 py-1 text-center">{d.WORK_STATUS}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {/* POPUP MODAL INPUT DATA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-7xl h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            
            <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-white">Input Data Button Summary</h3>
              <button 
                onClick={() => setIsModalOpen(false)} 
                disabled={isSaving} 
                className="text-slate-400 hover:text-white transition-colors disabled:cursor-not-allowed"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 flex-1 overflow-hidden flex flex-col">
              <div className="grid grid-cols-4 gap-4 bg-slate-950/30 p-4 border border-slate-800 rounded-xl">
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Factory</label>
                  <input type="text" value={modalForm.factory} disabled className="w-full bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-400 cursor-not-allowed" />
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Work Date</label>
                  <input 
                    type="date" 
                    value={modalForm.date} 
                    onChange={(e) => setModalForm(prev => ({ ...prev, date: e.target.value }))} 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none color-scheme-dark" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Line / Machine</label>
                  <Select
                    styles={selectStyles}
                    options={machineSelectOptions}
                    value={machineSelectOptions.find(o => o.value === modalForm.machineLine)}
                    onChange={(selected: any) => setModalForm(prev => ({ ...prev, machineLine: selected ? selected.value : '' }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Shift</label>
                  <div className="flex gap-6 items-center h-9">
                    <label className="flex items-center gap-2 text-sm text-white cursor-pointer"><input type="radio" name="m-shift" checked={modalForm.shift === 'DAY'} onChange={() => setModalForm(prev => ({ ...prev, shift: 'DAY' }))} className="accent-sky-500 w-4 h-4" /> Day</label>
                    <label className="flex items-center gap-2 text-sm text-white cursor-pointer"><input type="radio" name="m-shift" checked={modalForm.shift === 'NIGHT'} onChange={() => setModalForm(prev => ({ ...prev, shift: 'NIGHT' }))} className="accent-sky-500 w-4 h-4" /> Night</label>
                  </div>
                </div>
              </div>

              {/* GRID DATE RANGE DAN SEARCH FILTER */}
              <div className="grid grid-cols-4 gap-4 bg-slate-900 p-4 border border-slate-800 rounded-xl items-end">
                <div>
                  <label className="block text-xs font-medium text-sky-400 uppercase tracking-wider mb-1.5">Start Sew Date</label>
                  <input 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)} 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-sky-500 color-scheme-dark" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sky-400 uppercase tracking-wider mb-1.5">End Sew Date</label>
                  <input 
                    type="date" 
                    value={endDate} 
                    onChange={(e) => setEndDate(e.target.value)} 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-sky-500 color-scheme-dark" 
                  />
                </div>
                
                {/* KOLOM FILTER SEARCH TEXT */}
                <div>
                  <label className="block text-xs font-medium text-amber-400 uppercase tracking-wider mb-1.5">Search PO Number</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="Type to search PO Number" 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 focus:border-amber-500 rounded-lg pl-3 pr-8 py-1.5 text-sm text-white focus:outline-none placeholder-slate-500 font-medium" 
                    />
                    
                  </div>
                </div>

                {/* TOMBOL BARU UNTUK LOOKUP / GET DATA */}
                <div>
                  <button
                    type="button"
                    onClick={handleLoadData}
                    disabled={isDataLoading || !startDate || !endDate || !modalForm.factory}
                    className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:border-slate-700 disabled:cursor-not-allowed border border-transparent text-white font-semibold rounded-lg px-4 py-1.5 text-sm transition-colors duration-200 shadow-lg shadow-sky-900/20"
                  >
                    {isDataLoading ? 'Loading...' : '🔍 Get Data'}
                  </button>
                </div>
              </div>

              <div className="flex-1 border border-slate-800 rounded-xl overflow-hidden flex flex-col bg-slate-950/20">
                <div className="overflow-auto flex-1">
                  {isDataLoading ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
                      <span className="text-sm">Loading monitoring data based on date range...</span>
                    </div>
                  ) : monitoringData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                      No monitoring data found within this date range.
                    </div>
                ) : (
                  <div>
                      {/* --- AREA FILTER DI ATAS TABEL --- */}
                      <div className="flex items-center gap-3 mb-4 bg-slate-900 p-3 rounded-lg border border-slate-800">
                        <label htmlFor="part-filter" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          Filter Part:
                        </label>
                        <select
                          id="part-filter"
                          value={selectedPartFilter}
                          onChange={(e) => setSelectedPartFilter(e.target.value)}
                          className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded px-3 py-1.5 outline-none focus:border-sky-500 transition-colors min-w-[150px]"
                        >
                          <option value="">All Parts</option>
                          {uniqueParts.map((part) => (
                            <option key={part} value={part}>
                              {part}
                            </option>
                          ))}
                        </select>
                        
                        {/* Tombol Reset Filter jika sedang aktif */}
                        {selectedPartFilter && (
                          <button 
                            onClick={() => setSelectedPartFilter("")}
                            className="text-xs text-red-400 hover:text-red-300 transition-colors"
                          >
                            Clear Filter
                          </button>
                        )}
                      </div>

                      {/* --- STRUKTUR TABEL --- */}
                      {/* Hapus whitespace-nowrap dari induk tabel agar th panjang bisa wrap ke bawah */}
                      <table className="table-fixed w-full text-xs text-left">
                        <thead className="bg-slate-800/80 text-slate-200 sticky top-0 backdrop-blur-sm z-10">
                          <tr>
                            <th className="px-4 py-2.5 text-center w-[50px]">
                              <input 
                                type="checkbox" 
                                className="accent-sky-500 rounded cursor-pointer"
                                onChange={handleSelectAll}
                                checked={filteredMonitoringData.length > 0 && selectedAutoNos.length === filteredMonitoringData.length}
                              />
                            </th>
                            {/* Set lebar pasti pada th agar table-fixed bekerja secara presisi */}
                            <th className="px-3 py-2.5 w-[90px]">AUTO NO</th>
                            <th className="px-3 py-2.5 w-[130px] whitespace-normal leading-tight">MACHINE CODE</th>
                            <th className="px-3 py-2.5 w-[140px] whitespace-normal leading-tight">ASSEMBLY LINE</th>
                            <th className="px-3 py-2.5 w-[140px]">STYLE</th>
                            <th className="px-3 py-2.5 w-[120px]">BUYER</th>
                            <th className="px-3 py-2.5 w-[140px]">PO NO</th>
                            <th className="px-3 py-2.5 w-[160px]">PART</th>
                            <th className="px-3 py-2.5 w-[120px]">SIZE</th>
                            <th className="px-3 py-2.5 text-center w-[100px] whitespace-normal leading-tight">ORDER QTY</th>
                            <th className="px-3 py-2.5 text-center w-[100px] whitespace-normal leading-tight">PROD. QTY</th>
                            <th className="px-3 py-2.5 w-[100px]">SCHEDULE</th>
                          </tr>
                        </thead>
                        
                        <tbody className="divide-y divide-slate-800/60 text-slate-300">
                          {filteredMonitoringData.length === 0 ? (
                            <tr>
                              {/* Colspan disesuaikan menjadi 12 kolom karena total kolom header ada 12 */}
                              <td colSpan={12} className="text-center py-10 text-slate-500 font-medium bg-slate-950/10">
                                No data matches your search criteria.
                              </td>
                            </tr>
                          ) : (
                            filteredMonitoringData.map((item: any) => {
                              const autoNoStr = String(item.Col_AutoNo);
                              const isChecked = selectedAutoNos.includes(autoNoStr);
                              return (
                                <tr 
                                  key={autoNoStr} 
                                  className={`hover:bg-slate-800/40 cursor-pointer ${isChecked ? 'bg-sky-950/20 text-sky-300' : ''}`}
                                  onClick={() => handleCheckboxChange(autoNoStr)}
                                >
                                  <td className="px-4 py-2 text-center" onClick={(e) => e.stopPropagation()}>
                                    <input 
                                      type="checkbox" 
                                      className="accent-sky-500 rounded cursor-pointer"
                                      checked={isChecked}
                                      onChange={() => handleCheckboxChange(autoNoStr)}
                                    />
                                  </td>
                                  <td className="px-3 py-2 font-medium text-slate-400 truncate">{item.Col_AutoNo}</td>
                                  <td className="px-3 py-2 truncate">{item.Col_LineMachineName || item.Col_LineMachine}</td>
                                  <td className="px-3 py-2 text-white font-semibold truncate">{item.Col_LineAssemblyeName}</td>
                                  
                                  {/* KOLOM STYLE (HOVER ENABLED) */}
                                  <td className="px-3 py-2 text-white font-semibold relative group">
                                    <div className="truncate">{item.Col_Style ?? '-'}</div>
                                    {item.Col_Style && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.Col_Style}
                                      </span>
                                    )}
                                  </td>

                                  <td className="px-3 py-2 truncate">{item.Col_Buyer}</td>
                                  
                                  {/* KOLOM PO NO (HOVER ENABLED) */}
                                  <td className="px-3 py-2 text-xs relative group">
                                    <div className="truncate">{item.PO_NO ?? '-'}</div>
                                    {item.PO_NO && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.PO_NO}
                                      </span>
                                    )}
                                  </td>

                                  {/* KOLOM PART (HOVER ENABLED) */}
                                  <td className="px-3 py-2 relative group">
                                    <div className="truncate">{item.Col_Part ?? '-'}</div>
                                    {item.Col_Part && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.Col_Part}
                                      </span>
                                    )}
                                  </td>

                                  {/* KOLOM SIZE (HOVER ENABLED) */}
                                  <td className="px-3 py-2 relative group">
                                    <div className="truncate">{item.Col_Size ?? '-'}</div>
                                    {item.Col_Size && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.Col_Size}
                                      </span>
                                    )}
                                  </td>

                                  <td className="px-3 py-2 text-center font-mono truncate">{item.Col_OrderQty}</td>
                                  <td className="px-3 py-2 text-center truncate">{item.Col_ProdQty}</td>
                                  <td className="px-3 py-2 text-center truncate">{item.Col_Schedule}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                
                <div className="px-4 py-2 border-t border-slate-800 bg-slate-900/60 flex justify-between text-xs text-slate-400">
                  <span>Showing: <b>{filteredMonitoringData.length}</b> of <b>{monitoringData.length}</b> rows</span>
                  <span className="text-sky-400">Selected: <b>{selectedAutoNos.length}</b> item(s)</span>
                </div>
              </div>

            </div>

            <div className="px-6 py-4 bg-slate-800/30 border-t border-slate-800 flex justify-end gap-3">
              <button 
                onClick={() => setIsModalOpen(false)}
                disabled={isSaving}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveModal}
                disabled={selectedAutoNos.length === 0 || isSaving}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  selectedAutoNos.length === 0 || isSaving
                    ? 'bg-slate-800 text-slate-600 cursor-not-allowed' 
                    : 'bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/20'
                }`}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving to DB...
                  </>
                ) : (
                  'Save Data'
                )}
              </button>
            </div>

          </div>
        </div>
      )}
      {isMappingModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-7xl h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">

            <div className="px-6 py-4 bg-slate-800/50 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-white">Mapping Data ke Schedule</h3>
              <button
                onClick={() => setIsMappingModalOpen(false)}
                disabled={isSavingMapping}
                className="text-slate-400 hover:text-white transition-colors disabled:cursor-not-allowed"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 flex-1 overflow-hidden flex flex-col">
              {/* Header info - TANPA SHIFT */}
              <div className="grid grid-cols-3 gap-4 bg-slate-950/30 p-4 border border-slate-800 rounded-xl">
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Factory</label>
                  <input type="text" value={mappingForm.factory} disabled className="w-full bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-400 cursor-not-allowed" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Work Date</label>
                  <input
                    type="date"
                    value={mappingForm.date}
                    onChange={(e) => setMappingForm(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none color-scheme-dark"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">Line / Machine</label>
                  <Select
                    styles={selectStyles}
                    options={machineSelectOptions}
                    value={machineSelectOptions.find(o => o.value === mappingForm.machineLine)}
                    onChange={(selected: any) => setMappingForm(prev => ({ ...prev, machineLine: selected ? selected.value : '' }))}
                  />
                </div>
              </div>

              {/* Date range + search */}
              <div className="grid grid-cols-3 gap-4 bg-slate-900 p-4 border border-slate-800 rounded-xl items-end">
                <div>
                  <label className="block text-xs font-medium text-sky-400 uppercase tracking-wider mb-1.5">Start Sew Date</label>
                  <input
                    type="date"
                    value={mappingStartDate}
                    onChange={(e) => setMappingStartDate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-sky-500 color-scheme-dark"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sky-400 uppercase tracking-wider mb-1.5">End Sew Date</label>
                  <input
                    type="date"
                    value={mappingEndDate}
                    onChange={(e) => setMappingEndDate(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-sky-500 color-scheme-dark"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-amber-400 uppercase tracking-wider mb-1.5">Search PO Number</label>
                  <input
                    type="text"
                    placeholder="Type to search PO Number"
                    value={mappingSearchTerm}
                    onChange={(e) => setMappingSearchTerm(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 focus:border-amber-500 rounded-lg pl-3 pr-8 py-1.5 text-sm text-white focus:outline-none placeholder-slate-500 font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleLoadMappingData}
                  disabled={isMappingDataLoading || !mappingStartDate || !mappingEndDate || !mappingForm.factory}
                  className="bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:border-slate-700 disabled:cursor-not-allowed border border-transparent text-white font-semibold rounded-lg px-4 py-1.5 text-sm transition-colors duration-200 shadow-lg shadow-sky-900/20"
                >
                  {isMappingDataLoading ? 'Loading...' : '🔍 Get Data'}
                </button>
              </div>

              <div className="flex-1 border border-slate-800 rounded-xl overflow-hidden flex flex-col bg-slate-950/20">
                <div className="overflow-auto flex-1">
                  {isMappingDataLoading ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
                      <span className="text-sm">Loading monitoring data based on date range...</span>
                    </div>
                  ) : mappingMonitoringData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                      No monitoring data found within this date range.
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-3 mb-4 bg-slate-900 p-3 rounded-lg border border-slate-800">
                        <label htmlFor="mapping-part-filter" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          Filter Part:
                        </label>
                        <select
                          id="mapping-part-filter"
                          value={selectedMappingPartFilter}
                          onChange={(e) => setSelectedMappingPartFilter(e.target.value)}
                          className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded px-3 py-1.5 outline-none focus:border-sky-500 transition-colors min-w-[150px]"
                        >
                          <option value="">All Parts</option>
                          {uniqueMappingParts.map((part) => (
                            <option key={part} value={part}>{part}</option>
                          ))}
                        </select>
                        {selectedMappingPartFilter && (
                          <button
                            onClick={() => setSelectedMappingPartFilter("")}
                            className="text-xs text-red-400 hover:text-red-300 transition-colors"
                          >
                            Clear Filter
                          </button>
                        )}
                      </div>

                      <table className="table-fixed w-full text-xs text-left">
                        <thead className="bg-slate-800/80 text-slate-200 sticky top-0 backdrop-blur-sm z-10">
                          <tr>
                            <th className="px-4 py-2.5 text-center w-[50px]"></th>
                            <th className="px-3 py-2.5 w-[90px]">AUTO NO</th>
                            <th className="px-3 py-2.5 w-[130px] whitespace-normal leading-tight">MACHINE CODE</th>
                            <th className="px-3 py-2.5 w-[140px] whitespace-normal leading-tight">ASSEMBLY LINE</th>
                            <th className="px-3 py-2.5 w-[140px]">STYLE</th>
                            <th className="px-3 py-2.5 w-[120px]">BUYER</th>
                            <th className="px-3 py-2.5 w-[140px]">PO NO</th>
                            <th className="px-3 py-2.5 w-[160px]">PART</th>
                            <th className="px-3 py-2.5 w-[120px]">SIZE</th>
                            <th className="px-3 py-2.5 text-center w-[100px] whitespace-normal leading-tight">ORDER QTY</th>
                            <th className="px-3 py-2.5 text-center w-[100px] whitespace-normal leading-tight">PROD. QTY</th>
                            <th className="px-3 py-2.5 w-[100px]">SCHEDULE</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-800/60 text-slate-300">
                          {filteredMappingData.length === 0 ? (
                            <tr>
                              <td colSpan={12} className="text-center py-10 text-slate-500 font-medium bg-slate-950/10">
                                No data matches your search criteria.
                              </td>
                            </tr>
                          ) : (
                            filteredMappingData.map((item: any) => {
                              const autoNoStr = String(item.Col_AutoNo);
                              const isChecked = selectedMappingAutoNo === autoNoStr;
                              return (
                                <tr
                                  key={autoNoStr}
                                  className={`hover:bg-slate-800/40 cursor-pointer ${isChecked ? 'bg-sky-950/20 text-sky-300' : ''}`}
                                  onClick={() => handleSelectMappingRow(autoNoStr)}
                                >
                                  <td className="px-4 py-2 text-center" onClick={(e) => e.stopPropagation()}>
                                    <input
                                      type="radio"
                                      name="mapping-select"
                                      className="accent-sky-500 cursor-pointer"
                                      checked={isChecked}
                                      onChange={() => handleSelectMappingRow(autoNoStr)}
                                    />
                                  </td>
                                  <td className="px-3 py-2 font-medium text-slate-400 truncate">{item.Col_AutoNo}</td>
                                  <td className="px-3 py-2 truncate">{item.Col_LineMachineName || item.Col_LineMachine}</td>
                                  <td className="px-3 py-2 text-white font-semibold truncate">{item.Col_LineAssemblyeName}</td>
                                  <td className="px-3 py-2 text-white font-semibold relative group">
                                    <div className="truncate">{item.Col_Style ?? '-'}</div>
                                    {item.Col_Style && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.Col_Style}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 truncate">{item.Col_Buyer}</td>
                                  <td className="px-3 py-2 text-xs relative group">
                                    <div className="truncate">{item.PO_NO ?? '-'}</div>
                                    {item.PO_NO && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.PO_NO}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 relative group">
                                    <div className="truncate">{item.Col_Part ?? '-'}</div>
                                    {item.Col_Part && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.Col_Part}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 relative group">
                                    <div className="truncate">{item.Col_Size ?? '-'}</div>
                                    {item.Col_Size && (
                                      <span className="absolute z-50 hidden group-hover:block bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded p-2 top-8 left-3 max-w-[220px] shadow-xl whitespace-normal break-words pointer-events-none">
                                        {item.Col_Size}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-center font-mono truncate">{item.Col_OrderQty}</td>
                                  <td className="px-3 py-2 text-center truncate">{item.Col_ProdQty}</td>
                                  <td className="px-3 py-2 text-center truncate">{item.Col_Schedule}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="px-4 py-2 border-t border-slate-800 bg-slate-900/60 flex justify-between text-xs text-slate-400">
                  <span>Showing: <b>{filteredMappingData.length}</b> of <b>{mappingMonitoringData.length}</b> rows</span>
                  <span className="text-sky-400">Selected: <b>{selectedMappingAutoNo ? 1 : 0}</b> item</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-800/30 border-t border-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setIsMappingModalOpen(false)}
                disabled={isSavingMapping}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMapping}
                disabled={!selectedMappingAutoNo || isSavingMapping}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                  !selectedMappingAutoNo || isSavingMapping
                    ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                    : 'bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-900/20'
                }`}
              >
                {isSavingMapping ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Mapping'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ButtonSummaryTable