import { BASE_API_URL2 } from '@/config/api'
import type { FormerOutputResponse } from '@/features/FormerOutput/Recording/types/RecordingOutput'
import ExcelJS from 'exceljs'

export async function getFormerOutputRecording(
  factory: string,
  workDate: string,
  factory2?: string,
  machineLine?: string
): Promise<FormerOutputResponse> {
    const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory

    const url =
        `${BASE_API_URL2}/FO_FORMER_OUTPUT_RECORDING_VIEW` +
        `?FACTORY=${encodeURIComponent(factory1)}` +
        `&FACTORY2=${encodeURIComponent(factory || '')}` +
        `&WORKDATE=${encodeURIComponent(workDate)}` +
        `&MACHINELINE=${encodeURIComponent(machineLine || 'ALL')}`

    const res = await fetch(url)

    if (!res.ok) {
        throw new Error('Failed to fetch former output recording')
    }

  return res.json()
}

interface UpdateFormerOutputInOutParams {
  factory: string
  factory2?: string
  workDate: string
  timeHour: string // format "HH:MM", contoh "08:00"
  qtyType: 'IN' | 'OUT'
  qtyOutput: number
  colRowId: number
  user: string
  emplProcId: number
  colPo?: string
  detId: number
  colLine: number
}

export async function updateFormerOutputInOut(
  params: UpdateFormerOutputInOutParams
): Promise<{ status: string; message: string }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory

  const url =
    `${BASE_API_URL2}/FO_FORMER_OUTPUT_UPDATE_INOUT` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(params.factory2 || '')}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&TIMEHOUR=${encodeURIComponent(params.timeHour)}` +
    `&QTYTYPE=${encodeURIComponent(params.qtyType)}` +
    `&QTYOUTPUT=${params.qtyOutput}` +
    `&COLROWID=${params.colRowId}` +
    `&USER=${encodeURIComponent(params.user)}` +
    `&EMPL_PROC_ID=${params.emplProcId}` +
    `&COL_PO=${encodeURIComponent(params.colPo || '')}` +
    `&DETID=${params.detId}` +
    `&COL_LINE=${params.colLine}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to update former output in/out')
  }

  return res.json()
}


/**
 * Meng-copy seluruh data recording satu factory untuk satu tanggal kerja,
 * lewat endpoint ASMX FO_RECORDING_COPY yang membungkus SP FO_RECORDING_COPYDATA.
 */
export async function copyFormerOutputRecording(
  factory: string,
  workDate: string,
  userId: string
): Promise<{ status: string; message: string }> {
  //const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory
  const url =
    `${BASE_API_URL2}/FO_RECORDING_COPY` +
    `?FACTORY=${encodeURIComponent(factory)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&USERID=${encodeURIComponent(userId)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to copy former output recording')
  }

  return res.json()
}

interface SetFormerOutputOperatorParams {
  factory: string
  factory2?: string
  workDate: string
  emplNmbr: string
  colRowId: number
  user: string
  emplProcId: number
  colPo?: string
  detId: number
  colLine: number
  splitId: number
}

/**
 * Upsert data operator (NIK) ke baris recording tertentu, lewat endpoint ASMX
 * FO_RECORDING_SET_OPERATOR yang membungkus SP FO_RECORDING_SET_OPERATOR.
 * Response menyertakan empl_proc_id terbaru (ID lama atau ID baru hasil insert)
 * untuk dipakai update state di sisi React tanpa perlu refetch seluruh data.
 */
export async function setFormerOutputOperator(
  params: SetFormerOutputOperatorParams
): Promise<{ status: string; message: string; empl_proc_id?: number }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory
  const url =
    `${BASE_API_URL2}/FO_RECORDING_SET_OPERATOR` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(params.factory2 || '')}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&EMPL_NMBR=${encodeURIComponent(params.emplNmbr)}` +
    `&COLROWID=${params.colRowId}` +
    `&USER=${encodeURIComponent(params.user)}` +
    `&EMPL_PROC_ID=${params.emplProcId}` +
    `&COL_PO=${encodeURIComponent(params.colPo || '')}` +
    `&DETID=${params.detId}` +
    `&COL_LINE=${params.colLine}` +
    `&SPLITID=${params.splitId}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to set former output operator')
  }

  return res.json()
}

interface SplitFormerOutputQtyParams {
  factory: string
  factory2?: string
  workDate: string
  colRowId: number
  modulePart: string
  user: string
}

/**
 * Split qty satu baris recording, lewat endpoint ASMX FO_RECORDING_SPLIT
 * yang membungkus SP FO_RECORDING_SPLIT_QTY. Parameter @Row selalu dikirim
 * statis 1 sesuai ketentuan saat ini.
 */
export async function splitFormerOutputQty(
  params: SplitFormerOutputQtyParams
): Promise<{ status: string; message: string }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory
  const url =
    `${BASE_API_URL2}/FO_RECORDING_SPLIT` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(params.factory2 || '')}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&COLROWID=${params.colRowId}` +
    `&ROW=2` +
    `&MODULEPART=${encodeURIComponent(params.modulePart)}` +
    `&USER=${encodeURIComponent(params.user)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to split former output qty')
  }

  return res.json()
}

export async function checkWebAccess(factory: string, user: string): Promise<any> {
  const url = `${BASE_API_URL2}/FO_WEB_ACCESS?FACTORY=${encodeURIComponent(factory)}&USER=${encodeURIComponent(user)}`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

/**
 * Sinkronisasi data monitoring (tombol "Syncron Monitoring"), lewat endpoint
 * ASMX FO_SYNC_MONITORING yang membungkus SP FO_GET_MIDDLE_FORMER.
 * Operasi server-side murni, tidak mengembalikan data baris.
 */
export async function syncFormerOutputMonitoring(
  factory: string,
  user: string
): Promise<{ status: string; message: string }> {
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory
  const url =
    `${BASE_API_URL2}/FO_SYNC_MONITORING` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&USER=${encodeURIComponent(user)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to sync former output monitoring')
  }

  return res.json()
}

/**
 * Mengambil daftar data monitoring untuk dipilih di modal Add Recording,
 * lewat endpoint ASMX FO_VIEW_MONITORING yang membungkus SP FO_VIEW_MONITORING.
 * findText dikirim kosong saat fetch awal; filter selanjutnya dilakukan di client.
 */
export async function viewFormerOutputMonitoring(
  factory: string,
  findText: string = ''
): Promise<{ status: string; total_rows: number; data: any[] }> {
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory
  const url =
    `${BASE_API_URL2}/FO_VIEW_MONITORING` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FINDTEXT=${encodeURIComponent(findText)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch former output monitoring view')
  }

  return res.json()
}

/**
 * Menambahkan beberapa baris recording sekaligus dari hasil pilihan modal
 * Add Recording, lewat endpoint ASMX FO_ADD_RECORDING yang membungkus
 * SP FO_ADD_RECORDING_PAGE. rowIds dikirim sebagai array, lalu digabung
 * jadi string comma-separated (mengikuti pola @RowId NVARCHAR(MAX) di SP).
 */
export async function addFormerOutputRecording(
  factory: string,
  workDate: string,
  rowIds: string[],
  user: string,
  factory2?: string
): Promise<{ status: string; message: string }> {
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory
  const url =
    `${BASE_API_URL2}/FO_ADD_RECORDING` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(factory2 || factory)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&ROWID=${encodeURIComponent(rowIds.join(','))}` +
    `&USER=${encodeURIComponent(user)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to add former output recording')
  }

  return res.json()
}

/**
 * Reset operator + in/out untuk SATU baris recording (klik kanan row → Reset),
 * lewat endpoint ASMX FO_RECORDING_DELETE dengan TYPE='RESET'.
 */
export async function resetFormerOutputRow(
  Factory: string,
  colRowId: number,
  workDate: string,
  colLine: number,
  prodId: number
): Promise<{ status: string; message: string }> {
  const factory1 = Factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : Factory
  const url =
    `${BASE_API_URL2}/FO_RECORDING_DELETE` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&COLROWID=${colRowId}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&TYPE=${encodeURIComponent('RESET')}` +
    `&COL_LINE=${colLine}` +
    `&PRODID=${prodId}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to reset former output row')
  }

  return res.json()
}

export interface DeleteFormerOutputRowItem {
  colRowId: number
  colLine: number
  prodId: number
}

/**
 * Menghapus data hari ini untuk baris yang dipilih (bisa multi-row),
 * lewat endpoint ASMX FO_RECORDING_DELETE dengan TYPE='NOT ALL'.
 * colRowIds digabung jadi string comma-separated, lalu di-loop di backend.
 */
export async function deleteFormerOutputRows(
  items: DeleteFormerOutputRowItem[],
  workDate: string,
  factory: string
): Promise<{ status: string; message: string }> {
  const colRowIds = items.map(i => i.colRowId).join(',')
  const colLines  = items.map(i => i.colLine).join(',')
  const prodIds   = items.map(i => i.prodId).join(',')
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory

  const url =
    `${BASE_API_URL2}/FO_RECORDING_DELETE` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&COLROWID=${encodeURIComponent(colRowIds)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&TYPE=${encodeURIComponent('NOT ALL')}` +
    `&COL_LINE=${encodeURIComponent(colLines)}` +
    `&PRODID=${encodeURIComponent(prodIds)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to delete former output rows')
  return res.json()
}

/**
 * Menghapus SEMUA data recording untuk tanggal kerja tertentu (tombol "Delete All"),
 * lewat endpoint ASMX FO_RECORDING_DELETE dengan TYPE='ALL'.
 * colLine dan prodId tidak relevan untuk mode ini, tapi tetap dikirim 0
 * karena parameter SP mewajibkannya (tidak nullable).
 */
export async function deleteAllFormerOutputRecording(
  items: DeleteFormerOutputRowItem[],
  workDate: string,
  factory: string
): Promise<{ status: string; message: string }> {
  const colRowIds = items.map(i => i.colRowId).join(',')
  const colLines  = items.map(i => i.colLine).join(',')
  const prodIds   = items.map(i => i.prodId).join(',')
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory

  const url =
    `${BASE_API_URL2}/FO_RECORDING_DELETE` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&COLROWID=${encodeURIComponent(colRowIds)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&TYPE=${encodeURIComponent('ALL')}` +
    `&COL_LINE=${encodeURIComponent(colLines)}` +
    `&PRODID=${encodeURIComponent(prodIds)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to delete all former output recording')
  return res.json()
}

interface FinishFormerOutputRowParams {
  factory: string
  style: string
  fileNo: string
  colRowId: number
  lineName: string
  part: string
}

/**
 * Menandai satu baris recording sebagai "Finish" (klik kanan row → Finish),
 * lewat endpoint ASMX FO_RECORDING_FINISH yang membungkus SP FO_RECORDING_FINISH.
 */
export async function finishFormerOutputRow(
  params: FinishFormerOutputRowParams
): Promise<{ status: string; message: string }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory
  const url =
    `${BASE_API_URL2}/FO_RECORDING_FINISH` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&STYLE=${encodeURIComponent(params.style)}` +
    `&FILENO=${encodeURIComponent(params.fileNo)}` +
    `&COLROWID=${params.colRowId}` +
    `&LINENAME=${encodeURIComponent(params.lineName)}` +
    `&PART=${encodeURIComponent(params.part)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to finish former output row')
  }

  return res.json()
}


/**
 * Mengambil daftar mesin (LINE) dari TABLE_AUTOMACHINE untuk factory tertentu,
 * lewat endpoint ASMX FO_GET_MACHINE_LIST.
 * Dipakai untuk dropdown pilihan mesin di kolom NOMACHINE.
 */
export async function getMachineList(
  officeCode: string
): Promise<{ status: string; data: string[] }> {
  const factory1 = officeCode === 'YONGJIN 3-1' ? 'YONGJIN 3' : officeCode
  const url =
    `${BASE_API_URL2}/FO_GET_MACHINE_LIST` +
    `?OFFICECODE=${encodeURIComponent(factory1)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch machine list')
  return res.json()
}

interface UpdateFormerOutputFieldParams {
  factory: string
  factory2: string
  workDate: string
  colRowId: number
  field: string 
  value: string 
  user: string
  emplProcId: number
  splitId: number
}

/**
 * Update satu field pada baris recording (generic update),
 * lewat endpoint ASMX FO_FORMER_OUTPUT_UPDATE yang membungkus
 * SP [dbo].[FO_RECORDING_UPDATE].
 * Untuk update NOMACHINE: field = 'NOMACHINE', value = nilai LINE yang dipilih.
 */
export async function updateFormerOutputField(
  params: UpdateFormerOutputFieldParams
): Promise<{ status: string; message: string }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory
  const url =
    `${BASE_API_URL2}/FO_FORMER_OUTPUT_UPDATE` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(params.factory2)}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&COLROWID=${params.colRowId}` +
    `&FIELD=${encodeURIComponent(params.field)}` +
    `&VALUE=${encodeURIComponent(params.value)}` +
    `&USER=${encodeURIComponent(params.user)}` +
    `&EMPL_PROC_ID=${params.emplProcId}` +
    `&SPLITID=${params.splitId}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to update former output field')
  return res.json()
}


// ─── Export Excel Recording / Former Output (XLSX, styled) ─────────────────
//////////////////////////////////////////////////////////////////////////////
const C = {
  slate800: 'FF1E293B',
  slate300: 'FFCBD5E1',
  slateTextDark: 'FF1E293B',
  orange200: 'FFFED7AA',
  orangeTintIn: 'FFFDF2E4',
  orangeTintOut: 'FFFBE9D0',
  sky200: 'FF7DD3FC',
  skyTint: 'FFE0F7FF',
  skyText: 'FF0369A1',
  amber200: 'FFFDE68A',
  amberText: 'FFB45309',
  redText: 'FFB91C1C',
  slateText: 'FF64748B',
  border: 'FF94A3B8',
  white: 'FFFFFFFF',
}

function borderAll(): Partial<ExcelJS.Borders> {
  return {
    top: { style: 'thin', color: { argb: C.border } },
    left: { style: 'thin', color: { argb: C.border } },
    bottom: { style: 'thin', color: { argb: C.border } },
    right: { style: 'thin', color: { argb: C.border } },
  }
}

function headerCell(
  cell: ExcelJS.Cell,
  bg: string,
  opts: { textColor?: string; size?: number; bold?: boolean } = {}
) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
  cell.font = { bold: opts.bold ?? true, size: opts.size ?? 10, color: { argb: opts.textColor ?? C.slateTextDark } }
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  cell.border = borderAll()
}

type FixedCol = { header: string; key: string; width: number; orange?: boolean; numFmt?: string; align?: 'left' | 'center' }

const FIXED_COLS: FixedCol[] = [
  { header: 'ASSEMBLY LINE', key: 'NAMELINE', width: 14, align: 'left' },
  { header: 'MACHINE', key: 'NOMACHINE', width: 12, orange: true, align: 'center' },
  { header: 'PART', key: 'Part', width: 12, align: 'left' },
  { header: 'NIK', key: 'EMPL_NMBR', width: 12, orange: true, align: 'center' },
  { header: 'OPR NAME', key: 'OPR_NAME', width: 18, orange: true, align: 'left' },
  { header: 'FILE NO', key: 'Col_FileNo', width: 12, align: 'left' },
  { header: 'STYLE', key: 'Col_Style', width: 12, align: 'center' },
  { header: 'COLOR', key: 'Col_Color', width: 12, align: 'left' },
  { header: 'ORDER QTY', key: 'Col_OrderQty', width: 12, numFmt: '#,##0', align: 'center' },
  { header: 'PROD QTY', key: 'Col_ProdQty', width: 12, numFmt: '#,##0', align: 'center' },
  { header: '1 DAY TARGET', key: 'Col_1DayTarget', width: 12, numFmt: '#,##0', align: 'center' },
  { header: 'ITEM', key: 'Col_Type', width: 14, align: 'left' },
  { header: 'SCHEDULE', key: 'Col_Schedule', width: 14, align: 'left' },
  { header: 'SEWER', key: 'SEWER', width: 10, numFmt: '#,##0', align: 'center' },
  { header: 'HELPER', key: 'HELPER', width: 10, numFmt: '#,##0', align: 'center' },
  { header: 'WORK HOUR', key: 'Col_WorkHour', width: 12, numFmt: '#,##0.00', align: 'center' },
  { header: 'TIME SMV', key: 'TIMESMV', width: 12, numFmt: '#,##0.00', align: 'center' },
  { header: 'PART', key: 'Part', width: 12, align: 'left' },
]

const TOTAL_COLS: FixedCol[] = [
  { header: 'TOTAL INPUT', key: 'TotalInput', width: 12, numFmt: '#,##0', align: 'center' },
  { header: 'TOTAL OUTPUT SEW', key: 'TotalOutputSew', width: 14, numFmt: '#,##0', align: 'center' },
]

const TAIL_COLS: FixedCol[] = [
  { header: 'PO NUMBER', key: 'PO_NUMBER', width: 16, align: 'left' },
  { header: 'DET ID', key: 'DetID', width: 12, align: 'center' },
  { header: 'ROWKEY', key: 'ColRowId', width: 12, align: 'center' },
  { header: 'AUTO NO', key: 'Col_GroupNo', width: 12, align: 'center' },
  { header: 'SPLIT ID', key: 'SPLITID', width: 12, align: 'center' },
  { header: 'PROC ID', key: 'Empl_Proc_Id', width: 12, align: 'center' },
]

/**
 * Export tabel Recording / Former Output ke XLSX, mengikuti struktur tabel di UI:
 * kolom tetap (rowSpan 2) → grup slot jam (colSpan 2, IN/OUT) → INPUT/OUTPUT TODAY → BALANCE → kolom identitas.
 *
 * @param rows      Data baris (searchedRows)
 * @param hourSlots Daftar slot jam, sama seperti FORMER_OUTPUT_HOUR_SLOTS di komponen (mis. ['07:00-08:00', ...])
 * @param filename  Nama file tanpa ekstensi
 */
export async function exportRecordingToXLSX(
  rows: any[],
  hourSlots: string[],
  filename: string = 'Recording'
): Promise<void> {
  if (!rows.length) return

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Recording System'
  workbook.created = new Date()
  const sheet = workbook.addWorksheet('Recording', { views: [{ state: 'frozen', xSplit: 3, ySplit: 2 }] })

  // ── Susunan kolom lengkap ──
  const midCols: FixedCol[] = []
  hourSlots.forEach(slot => {
    midCols.push({ header: 'IN', key: `${slot}_IN`, width: 9, align: 'center', numFmt: '#,##0' })
    midCols.push({ header: 'OUT', key: `${slot}_OUT`, width: 9, align: 'center', numFmt: '#,##0' })
  })
  const todayCols: FixedCol[] = [
    { header: 'INPUT TODAY', key: '__inputToday', width: 12, align: 'center', numFmt: '#,##0' },
    { header: 'OUTPUT TODAY', key: '__outputToday', width: 12, align: 'center', numFmt: '#,##0' },
  ]
  const balanceCol: FixedCol = { header: 'BALANCE', key: '__balance', width: 12, align: 'center', numFmt: '#,##0' }

  const allCols = [...FIXED_COLS, ...midCols, ...todayCols, ...TOTAL_COLS, balanceCol, ...TAIL_COLS]

  sheet.columns = allCols.map((c, i) => ({ key: `c${i}`, width: c.width }))

  // ── Header row 1 ──
  const r1 = sheet.getRow(1)
  r1.height = 24
  let colIdx = 1

  FIXED_COLS.forEach(c => {
    sheet.mergeCells(1, colIdx, 2, colIdx)
    headerCell(r1.getCell(colIdx), c.orange ? C.orange200 : C.slate300)
    r1.getCell(colIdx).value = c.header
    colIdx++
  })

  hourSlots.forEach(slot => {
    sheet.mergeCells(1, colIdx, 1, colIdx + 1)
    headerCell(r1.getCell(colIdx), C.slate800, { textColor: 'FF38BDF8' })
    r1.getCell(colIdx).value = slot
    colIdx += 2
  })

  todayCols.forEach(c => {
    sheet.mergeCells(1, colIdx, 2, colIdx)
    headerCell(r1.getCell(colIdx), C.sky200)
    r1.getCell(colIdx).value = c.header
    colIdx++
  })

  TOTAL_COLS.forEach(c => {
    sheet.mergeCells(1, colIdx, 2, colIdx)
    headerCell(r1.getCell(colIdx), C.slate300)
    r1.getCell(colIdx).value = c.header
    colIdx++
  })

  sheet.mergeCells(1, colIdx, 2, colIdx)
  headerCell(r1.getCell(colIdx), C.amber200)
  r1.getCell(colIdx).value = 'BALANCE'
  colIdx++

  TAIL_COLS.forEach(c => {
    sheet.mergeCells(1, colIdx, 2, colIdx)
    headerCell(r1.getCell(colIdx), C.slate300)
    r1.getCell(colIdx).value = c.header
    colIdx++
  })

  // ── Header row 2 (sub-header IN/OUT untuk slot jam) ──
  const r2 = sheet.getRow(2)
  r2.height = 18
  let hourStartCol = FIXED_COLS.length + 1
  hourSlots.forEach(() => {
    headerCell(r2.getCell(hourStartCol), C.orangeTintIn, { textColor: C.slateTextDark, size: 9 })
    r2.getCell(hourStartCol).value = 'IN'
    headerCell(r2.getCell(hourStartCol + 1), C.orangeTintOut, { textColor: C.slateTextDark, size: 9 })
    r2.getCell(hourStartCol + 1).value = 'OUT'
    hourStartCol += 2
  })

  // ── Balance per grup (Col_GroupNo + Part), sama seperti logika balanceMap di UI ──
  const groupOutputTotal: Record<string, number> = {}
  rows.forEach(r => {
    const key = `${r.Col_GroupNo ?? ''}_${r.Part ?? ''}`
    groupOutputTotal[key] = (groupOutputTotal[key] ?? 0) + Number(r.TotalOutputSew ?? 0)
  })

  // ── Data rows ──
  rows.forEach((r, idx) => {
    const inputToday = hourSlots.reduce((sum, slot) => sum + Number(r[`${slot}_IN`] ?? 0), 0)
    const outputToday = hourSlots.reduce((sum, slot) => sum + Number(r[`${slot}_OUT`] ?? 0), 0)
    const groupKey = `${r.Col_GroupNo ?? ''}_${r.Part ?? ''}`
    const balance = Number(r.Col_ProdQty ?? 0) - (groupOutputTotal[groupKey] ?? 0)

    const values: Record<string, any> = {}
    FIXED_COLS.forEach((c, i) => { values[`c${i}`] = r[c.key] ?? '' })
    let offset = FIXED_COLS.length
    hourSlots.forEach((slot, si) => {
      values[`c${offset + si * 2}`] = Number(r[`${slot}_IN`] ?? 0) || null
      values[`c${offset + si * 2 + 1}`] = Number(r[`${slot}_OUT`] ?? 0) || null
    })
    offset += hourSlots.length * 2
    values[`c${offset}`] = inputToday || null
    values[`c${offset + 1}`] = outputToday || null
    offset += 2
    TOTAL_COLS.forEach((c, i) => { values[`c${offset + i}`] = r[c.key] ?? null })
    offset += TOTAL_COLS.length
    values[`c${offset}`] = balance
    offset += 1
    TAIL_COLS.forEach((c, i) => { values[`c${offset + i}`] = r[c.key] ?? '' })

    const row = sheet.addRow(values)
    row.height = 18

    const isMachineBreak = idx > 0 && rows[idx - 1].NOMACHINE !== r.NOMACHINE

    allCols.forEach((c, i) => {
      const cell = row.getCell(i + 1)
      cell.alignment = { vertical: 'middle', horizontal: c.align ?? 'left' }
      if (c.numFmt) cell.numFmt = c.numFmt
      cell.border = {
        top: { style: isMachineBreak ? 'medium' : 'thin', color: { argb: isMachineBreak ? 'FFEF4444' : C.border } },
        left: { style: 'thin', color: { argb: C.border } },
        bottom: { style: 'thin', color: { argb: C.border } },
        right: { style: 'thin', color: { argb: C.border } },
      }

      if (c.orange) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1E0' } }
      } else if (i >= FIXED_COLS.length && i < FIXED_COLS.length + hourSlots.length * 2) {
        const isIn = (i - FIXED_COLS.length) % 2 === 0
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isIn ? C.orangeTintIn : C.orangeTintOut } }
      } else if (c.key === '__inputToday' || c.key === '__outputToday') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.skyTint } }
        cell.font = { color: { argb: C.skyText }, bold: true }
      } else if (c.key === '__balance') {
        cell.font = {
          bold: true,
          color: { argb: balance > 0 ? C.amberText : balance < 0 ? C.redText : C.slateText },
        }
      }
    })
  })

  sheet.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: allCols.length } }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Split qty satu baris recording, lewat endpoint ASMX FO_RECORDING_SPLIT
 * yang membungkus SP FO_RECORDING_SPLIT_QTY. Parameter @Row selalu dikirim
 * statis 1 sesuai ketentuan saat ini.
 */

interface MoveFormerOutputQtyParams {
  factory: string
  factory2?: string
  prodid: number
  workDate: string
  type: string
}

export async function MoveFactoryFormerOutput(
  params: MoveFormerOutputQtyParams
): Promise<{ status: string; message: string }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory
  const url =
    `${BASE_API_URL2}/FO_RECORDING_CHANGE_FACTORY` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(params.factory2 || '')}` +
    `&EMPL_PROC_ID=${params.prodid}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&TYPE=${encodeURIComponent(params.type)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to split former output qty')
  }

  return res.json()
}