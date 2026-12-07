import { BASE_API_URL2 } from '@/config/api'
import type { DailyOutputResponse } from '@/features/FormerOutput/DailyOutput/types/DailyOutput'
import ExcelJS from 'exceljs'

export async function getDailyOutput(
  factory: string,
  workDate: string,
  factory2?: string,
  machineLine?: string,
  user?: string
): Promise<DailyOutputResponse> {
    const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory

    const url =
        `${BASE_API_URL2}/FO_DAILY_OUTPUT_VIEW` +
        `?FACTORY=${encodeURIComponent(factory1)}` +
        `&FACTORY2=${encodeURIComponent(factory || '')}` +
        `&WORKDATE=${encodeURIComponent(workDate)}` +
        `&MACHINELINE=${encodeURIComponent(machineLine || 'ALL')}` +
        `&USER=${encodeURIComponent(user || '')}`

    const res = await fetch(url)

    if (!res.ok) {
        throw new Error('Failed to fetch former output recording')
    }

  return res.json()
}


interface UpdateDailyOutputParams {
  factory: string
  factory2: string
  workDate: string
  colRowId: number
  emplProcId: number
  field: string   // nama kolom yang diupdate, sesuai @FIELD di SP
  value: string   // nilai baru (selalu string, SP yang konversi tipe)
  user: string
}

/**
 * Update satu field pada baris Daily Output,
 * lewat endpoint ASMX FO_DAILY_OUTPUT_UPDATE yang membungkus
 * SP [dbo].[FO_DAILYOUTPUT_UPDATE].
 *
 * Mapping @FIELD → kolom:
 *   Col_WorkShift, Sewing, SPEC, Col_FileNo, RPM, SetAcrylic,
 *   WorkDay, AcrylicPanel, Prep, WorkHour, Col_BrokenMachine, TimeSMV, Remark
 */
export async function updateDailyOutput(
  params: UpdateDailyOutputParams
): Promise<{ status: string; message: string }> {
  const factory1 = params.factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : params.factory

  const url =
    `${BASE_API_URL2}/FO_DAILY_OUTPUT_UPDATE` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&FACTORY2=${encodeURIComponent(params.factory2)}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&COLROWID=${params.colRowId}` +
    `&EMPL_PROC_ID=${params.emplProcId}` +
    `&FIELD=${encodeURIComponent(params.field)}` +
    `&VALUE=${encodeURIComponent(params.value)}` +
    `&USER=${encodeURIComponent(params.user)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to update daily output field')
  return res.json()
}

// ─── Remove Row ────────────────────────────────────────────────────────────────

/**
 * Menghapus satu baris Daily Output (klik kanan → Remove),
 * lewat endpoint ASMX FO_DAILY_OUTPUT_REMOVE yang membungkus SP FO_REMOVE_DAILYOUTPUT.
 */
export async function removeDailyOutputRow(
  factory: string,
  factory2: string,
  workDate: string,
  emplProcId: number
): Promise<{ status: string; message: string }> {
  const url =
    `${BASE_API_URL2}/FO_DAILY_OUTPUT_REMOVE` +
    `?FACTORY=${encodeURIComponent(factory)}` +
    `&FACTORY2=${encodeURIComponent(factory2)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&EMPL_PROC_ID=${emplProcId}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to remove daily output row')
  return res.json()
}

// ─── Productivity Modal ────────────────────────────────────────────────────────

/**
 * Mengambil data tab DATA di modal Productivity,
 * lewat endpoint ASMX FO_PROD_VIEWDATA yang membungkus SP FO_PROD_VIEWDATA.
 */
export async function getProdViewData(
  factory: string,
  userId: string,
  periode: string  // format YYYYMM, mis. "202607"
): Promise<{ status: string; total_rows: number; data: any[] }> {
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory
  const url =
    `${BASE_API_URL2}/FO_PROD_VIEWDATA` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&USERID=${encodeURIComponent(userId)}` +
    `&PERIODE=${encodeURIComponent(periode)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch prod view data')
  return res.json()
}

/**
 * Mengambil data tab SUMMARY di modal Productivity,
 * lewat endpoint ASMX FO_PROD_VIEWSUMMARY yang membungkus SP FO_PROD_VIEWSUMMARY.
 */
export async function getProdViewSummary(
  factory: string,
  userId: string,
  periode: string  // format YYYYMM, mis. "202607"
): Promise<{ status: string; total_rows: number; data: any[] }> {
  const factory1 = factory === 'YONGJIN 3-1' ? 'YONGJIN 3' : factory
  const url =
    `${BASE_API_URL2}/FO_PROD_VIEWSUMMARY` +
    `?FACTORY=${encodeURIComponent(factory1)}` +
    `&USERID=${encodeURIComponent(userId)}` +
    `&PERIODE=${encodeURIComponent(periode)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch prod view summary')
  return res.json()
}

// ─── Generate (2 step sequential) ─────────────────────────────────────────────

/**
 * Step 1: Send Daily Report untuk satu factory dan satu bulan.
 * WorkDate yang dikirim ke SP adalah tanggal 1 bulan period (YYYY-MM-01).
 */
export async function generateDailyReport(
  factory: string,
  factory2: string,
  workDate: string,
  user: string,
  assemblyLine: string = ''
): Promise<{ status: string; message: string }> {
  const url =
    `${BASE_API_URL2}/FO_SEND_DAILY_REPORT` +
    `?FACTORY=${encodeURIComponent(factory)}` +
    `&FACTORY2=${encodeURIComponent(factory2)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&ASSEMBLYLINE=${encodeURIComponent(assemblyLine)}` +
    `&USER=${encodeURIComponent(user)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to send daily report')
  return res.json()
}

/**
 * Step 2: Generate data produksi untuk satu periode (YYYYMM).
 * FromDate dan ToDate dihitung di backend (tanggal 1 dan akhir bulan).
 */
export async function generateProdData(
  periode: string,  // format YYYYMM
  user: string
): Promise<{ status: string; message: string }> {
  const url =
    `${BASE_API_URL2}/FO_GENERATE_PROD_DATA` +
    `?PERIODE=${encodeURIComponent(periode)}` +
    `&USER=${encodeURIComponent(user)}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to generate prod data')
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

// ─── Export Excel ──────────────────────────────────────────────────────────────
/**
 * Export tabel Daily Output ke Excel (client-side, tidak butuh API baru).
 * Memakai teknik data URI CSV yang dibuka browser sebagai download.
 * Untuk output Excel sesungguhnya bisa diintegrasikan dengan library xlsx.
 */
// ─── Export Excel (XLSX, styled) ────────────────────────────────────────────


// Warna disamakan dengan tampilan tabel (Tailwind bg-orange-200 & bg-slate-300)
const COLOR_ORANGE = 'FFFED7AA'
const COLOR_SLATE = 'FFCBD5E1'
const COLOR_HEADER_TEXT = 'FF1E293B' // slate-800
const COLOR_BORDER = 'FF94A3B8'      // slate-400

type ColDef = {
  header: string
  key: string
  width: number
  bg: string
  numFmt?: string
  align?: 'left' | 'center' | 'right'
  // getter khusus untuk kolom hasil kalkulasi (kalau tidak diisi, ambil langsung dari row[key])
  value?: (r: any) => any
}

function calcFields(r: any) {
  const actualwork =
    r.WorkHour && r.Col_BrokenMachine ? r.WorkHour - r.Col_BrokenMachine : 0

  const hourT = r.TimeSMV ? Number((60 / r.TimeSMV).toFixed(0)) : 0

  const dailyT =
    r.TimeSMV && r.WorkHour && r.Col_BrokenMachine
      ? Number(((60 / r.TimeSMV) * (r.WorkHour - r.Col_BrokenMachine)).toFixed(0))
      : 0

  const smvOutput =
    r.TimeSMV && r.TotalOutputSew
      ? Number(((r.TimeSMV * r.TotalOutputSew) / 60).toFixed(2))
      : 0

  const achievement =
    r.TotalOutputSew && r.TimeSMV && r.WorkHour && r.Col_BrokenMachine
      ? Number(
          (
            (r.TotalOutputSew /
              ((60 / r.TimeSMV) * (r.WorkHour - r.Col_BrokenMachine))) *
            100
          ).toFixed(2)
        )
      : 0

  return { actualwork, hourT, dailyT, smvOutput, achievement }
}

const COLUMNS: ColDef[] = [
  { header: 'WORKSHIFT', key: 'Col_WorkShift', width: 12, bg: COLOR_ORANGE, align: 'center' },
  { header: 'NO MACHINE', key: 'NOMACHINE', width: 14, bg: COLOR_SLATE, align: 'center' },
  { header: 'SEWING', key: 'Sewing', width: 14, bg: COLOR_ORANGE, align: 'center' },
  { header: 'ASSEMBLY', key: 'ASSEMBLY_LINE', width: 14, bg: COLOR_SLATE, align: 'center' },
  { header: 'SPEC.', key: 'SPEC', width: 12, bg: COLOR_ORANGE, align: 'center' },
  { header: 'NIK', key: 'EMPL_NMBR', width: 12, bg: COLOR_SLATE, align: 'center' },
  { header: 'OPERATOR NAME', key: 'OPR_NAME', width: 22, bg: COLOR_SLATE, align: 'left' },
  { header: 'BUYER', key: 'Col_Buyer', width: 14, bg: COLOR_SLATE, align: 'left' },
  { header: 'STYLE#', key: 'Col_Style', width: 14, bg: COLOR_SLATE, align: 'center' },
  { header: 'FILE NO#', key: 'Col_FileNo', width: 12, bg: COLOR_ORANGE, align: 'center' },
  { header: 'RPM', key: 'RPM', width: 8, bg: COLOR_ORANGE, align: 'center', numFmt: '#,##0' },
  { header: 'ITEM', key: 'Col_Type', width: 14, bg: COLOR_SLATE, align: 'left' },
  { header: 'PART', key: 'Part', width: 14, bg: COLOR_SLATE, align: 'left' },
  { header: 'SET / ACRYLIC', key: 'SetAcrylic', width: 14, bg: COLOR_ORANGE, align: 'center' },
  { header: 'WORK DAY', key: 'WorkDay', width: 10, bg: COLOR_ORANGE, align: 'center', numFmt: '#,##0' },
  { header: 'ACRYLIC PANEL (PER SIZE)', key: 'AcrylicPanel', width: 18, bg: COLOR_ORANGE, align: 'center' },
  { header: 'LENGTH', key: 'Col_Length', width: 12, bg: COLOR_ORANGE, align: 'center' },
  { header: 'PREPARATION TIME (MENIT)', key: 'Prep', width: 16, bg: COLOR_ORANGE, align: 'center', numFmt: '#,##0.00' },
  { header: 'WORK HOUR', key: 'WorkHour', width: 12, bg: COLOR_ORANGE, align: 'center', numFmt: '#,##0.00' },
  { header: 'BROKEN & SETTING MACHINE', key: 'Col_BrokenMachine', width: 18, bg: COLOR_ORANGE, align: 'center', numFmt: '#,##0.00' },
  { header: 'OUTPUT', key: 'TotalOutputSew', width: 10, bg: COLOR_SLATE, align: 'center', numFmt: '#,##0' },
  { header: 'ACTUAL WORKING HOUR', key: 'actualwork', width: 16, bg: COLOR_SLATE, align: 'center', numFmt: '#,##0.00', value: r => calcFields(r).actualwork },
  { header: 'TIME SMV', key: 'TimeSMV', width: 12, bg: COLOR_ORANGE, align: 'center', numFmt: '#,##0.00' },
  { header: 'HOURLY TARGET (PCS)', key: 'hourT', width: 16, bg: COLOR_SLATE, align: 'center', numFmt: '#,##0', value: r => calcFields(r).hourT },
  { header: 'DAILY TARGET (PCS)', key: 'dailyT', width: 16, bg: COLOR_SLATE, align: 'center', numFmt: '#,##0', value: r => calcFields(r).dailyT },
  { header: 'ACHIEVEMENT RATE (%)', key: 'achievement', width: 16, bg: COLOR_SLATE, align: 'center', numFmt: '0.00"%"', value: r => calcFields(r).achievement },
  { header: 'REMARK', key: 'Remark', width: 20, bg: COLOR_ORANGE, align: 'left' },
  { header: 'PO NUMBER', key: 'PO_NUMBER', width: 16, bg: COLOR_SLATE, align: 'left' },
  { header: '(SMV × OUTPUT) / 60', key: 'smvOutput', width: 16, bg: COLOR_SLATE, align: 'center', numFmt: '#,##0.00', value: r => calcFields(r).smvOutput },
  { header: 'GROUP ID', key: 'DetID', width: 12, bg: COLOR_SLATE, align: 'center' },
  { header: 'COL ROW ID', key: 'ColRowId', width: 12, bg: COLOR_SLATE, align: 'center' },
  { header: 'SPLIT ID', key: 'SPLITID', width: 12, bg: COLOR_SLATE, align: 'center' },
  { header: 'PROC ID', key: 'Empl_Proc_Id', width: 12, bg: COLOR_SLATE, align: 'center' },
  { header: 'PRODUCTIVITY', key: 'productivity', width: 14, bg: COLOR_SLATE, align: 'center', numFmt: '0.00"%"', value: r => calcFields(r).achievement },
]

export async function exportDailyOutputToXLSX(
  rows: any[],
  filename: string = 'DailyOutput'
): Promise<void> {
  if (!rows.length) return

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Daily Output System'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Daily Output', {
    views: [{ state: 'frozen', ySplit: 1 }], // freeze header row
  })

  sheet.columns = COLUMNS.map(c => ({
    header: c.header,
    key: c.key,
    width: c.width,
  }))

  // ── Header styling ──
  const headerRow = sheet.getRow(1)
  headerRow.height = 26
  COLUMNS.forEach((c, i) => {
    const cell = headerRow.getCell(i + 1)
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: c.bg },
    }
    cell.font = { bold: true, size: 10, color: { argb: COLOR_HEADER_TEXT } }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    cell.border = {
      top: { style: 'thin', color: { argb: COLOR_BORDER } },
      left: { style: 'thin', color: { argb: COLOR_BORDER } },
      bottom: { style: 'medium', color: { argb: COLOR_BORDER } },
      right: { style: 'thin', color: { argb: COLOR_BORDER } },
    }
  })

  // ── Data rows ──
  rows.forEach((r, idx) => {
    const rowData: Record<string, any> = {}
    COLUMNS.forEach(c => {
      rowData[c.key] = c.value ? c.value(r) : r[c.key] ?? ''
    })
    const row = sheet.addRow(rowData)
    row.height = 18

    const isMachineBreak =
      idx > 0 && rows[idx - 1].NOMACHINE !== r.NOMACHINE
    const zebra = idx % 2 === 1

    COLUMNS.forEach((c, i) => {
      const cell = row.getCell(i + 1)
      cell.alignment = { vertical: 'middle', horizontal: c.align ?? 'left' }
      if (c.numFmt) cell.numFmt = c.numFmt

      cell.border = {
        top: { style: isMachineBreak ? 'medium' : 'thin', color: { argb: isMachineBreak ? 'FFEF4444' : COLOR_BORDER } },
        left: { style: 'thin', color: { argb: COLOR_BORDER } },
        bottom: { style: 'thin', color: { argb: COLOR_BORDER } },
        right: { style: 'thin', color: { argb: COLOR_BORDER } },
      }

      // Kolom yang bisa diedit di UI tetap ditandai warna oranye muda, kolom lain zebra abu-abu tipis
      if (c.bg === COLOR_ORANGE) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1E0' } }
      } else if (zebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
      }
    })
  })

  // ── Autofilter & extras ──
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: COLUMNS.length },
  }
  sheet.properties.defaultRowHeight = 18

  // ── Generate & download ──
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

// ─── Export Productivity Excel ────────────────────────────────────────────────

type TabType = 'DATA' | 'SUMMARY'

// Palet warna disamakan dengan UI (Tailwind slate & red)
const C = {
  slate800: 'FF1E293B',
  slate700: 'FF334155',
  slate600: 'FF475569',
  slateText: 'FFCBD5E1',
  slateTextDim: 'FF94A3B8',
  red700: 'FFB91C1C',
  red800: 'FF7F1D1D',
  red900: 'FF5C1616',
  redTint: 'FFFCEBEB',
  yellowTint: 'FFFEF9C3',
  yellowText: 'FF92400E',
  blueTint: 'FFE0F2FE',
  blueText: 'FF0369A1',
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
  cell.font = {
    bold: opts.bold ?? true,
    size: opts.size ?? 10,
    color: { argb: opts.textColor ?? C.white },
  }
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  cell.border = borderAll()
}

// ── Formatter angka & persen (dipakai sebagai numFmt Excel, bukan string) ──
const NUM_FMT = '#,##0.00'
const PCT_FMT = '0.00"%"'

// ══════════════════════════════════════════════════════════════════════════
// TAB: DATA
// ══════════════════════════════════════════════════════════════════════════
function buildDataSheet(workbook: ExcelJS.Workbook, rows: any[]) {
  const sheet = workbook.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 1 }] })

  const columns = [
    { header: 'WORK DATE', key: 'WORK_DATE', width: 16, pct: false },
    { header: 'YJ1 TOTAL', key: 'YJ1_TOTAL', width: 14, pct: true },
    { header: 'YJ2 TOTAL', key: 'YJ2_TOTAL', width: 14, pct: true },
    { header: 'YJ3 SUB TOTAL', key: 'YJ3_SUBTOTAL', width: 16, pct: true },
    { header: 'YJ3-1 SUB TOTAL', key: 'YJ31_SUBTOTAL', width: 16, pct: true },
    { header: 'YJ3 TOTAL', key: 'YJ3_TOTAL', width: 14, pct: true },
    { header: 'GRAND TOTAL', key: 'GRAND_TOTAL', width: 16, pct: true },
  ]

  sheet.columns = columns.map(c => ({ header: c.header, key: c.key, width: c.width }))

  const headerRow = sheet.getRow(1)
  headerRow.height = 24
  columns.forEach((_, i) => headerCell(headerRow.getCell(i + 1), C.slate800))

  rows.forEach(r => {
    const isAverage = String(r.WORK_DATE ?? '').toUpperCase() === 'AVERAGE'
    const rowData: Record<string, any> = {}
    columns.forEach(c => {
      const raw = r[c.key]
      rowData[c.key] =
        c.key === 'WORK_DATE'
          ? isAverage ? 'AVERAGE' : raw
          : raw === null || raw === undefined || raw === 0
          ? null
          : raw
    })
    const row = sheet.addRow(rowData)
    row.height = 18

    columns.forEach((c, i) => {
      const cell = row.getCell(i + 1)
      cell.border = borderAll()
      cell.alignment = { vertical: 'middle', horizontal: c.key === 'WORK_DATE' ? 'left' : 'center' }
      if (c.pct) cell.numFmt = PCT_FMT

      if (isAverage) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.yellowTint } }
        cell.font = { bold: true, color: { argb: C.yellowText }, size: 10 }
      }
    })
  })

  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } }
}

// ══════════════════════════════════════════════════════════════════════════
// TAB: SUMMARY (multi-level header, merge cell, grup YJ1/YJ2/YJ3/YJ3-1)
// ══════════════════════════════════════════════════════════════════════════
function buildSummarySheet(workbook: ExcelJS.Workbook, rows: any[]) {
  const sheet = workbook.addWorksheet('Summary', { views: [{ state: 'frozen', xSplit: 1, ySplit: 3 }] })

  // Definisi kolom data (urutan HARUS sama dengan tbody di UI)
  const dataCols: { header: string; key: string; pct: boolean; group: 'yj1' | 'yj2' | 'yj3' | 'yj31' | 'none' }[] = [
    { header: 'OUTPUT', key: 'YJ1_OUTPUT_PROD1', pct: false, group: 'yj1' },
    { header: 'WORKHOUR', key: 'YJ1_WH_PROD1', pct: false, group: 'yj1' },
    { header: 'PRODUCTIVITY', key: 'YJ1_PROD1', pct: true, group: 'yj1' },
    { header: 'OUTPUT', key: 'YJ1_OUTPUT_PROD2', pct: false, group: 'yj1' },
    { header: 'WORKHOUR', key: 'YJ1_WH_PROD2', pct: false, group: 'yj1' },
    { header: 'PRODUCTIVITY', key: 'YJ1_PROD2', pct: true, group: 'yj1' },
    { header: 'SUB TOTAL YJ1', key: 'YJ1_TOTAL', pct: true, group: 'yj1' },

    { header: 'OUTPUT', key: 'YJ2_OUTPUT_PROD1', pct: false, group: 'yj2' },
    { header: 'WORKHOUR', key: 'YJ2_WH_PROD1', pct: false, group: 'yj2' },
    { header: 'PRODUCTIVITY', key: 'YJ2_PROD1', pct: true, group: 'yj2' },
    { header: 'OUTPUT', key: 'YJ2_OUTPUT_PROD2', pct: false, group: 'yj2' },
    { header: 'WORKHOUR', key: 'YJ2_WH_PROD2', pct: false, group: 'yj2' },
    { header: 'PRODUCTIVITY', key: 'YJ2_PROD2', pct: true, group: 'yj2' },
    { header: 'SUB TOTAL YJ2', key: 'YJ2_TOTAL', pct: true, group: 'yj2' },

    { header: 'OUTPUT', key: 'YJ3_OUTPUT_PROD1', pct: false, group: 'yj3' },
    { header: 'WORKHOUR', key: 'YJ3_WH_PROD1', pct: false, group: 'yj3' },
    { header: 'PRODUCTIVITY', key: 'YJ3_PROD1', pct: true, group: 'yj3' },
    { header: 'OUTPUT', key: 'YJ3_OUTPUT_PROD2', pct: false, group: 'yj3' },
    { header: 'WORKHOUR', key: 'YJ3_WH_PROD2', pct: false, group: 'yj3' },
    { header: 'PRODUCTIVITY', key: 'YJ3_PROD2', pct: true, group: 'yj3' },
    { header: 'SUB TOTAL YJ3', key: 'YJ3_SUBTOTAL', pct: true, group: 'yj3' },

    { header: 'OUTPUT', key: 'YJ31_OUTPUT_PROD', pct: false, group: 'yj31' },
    { header: 'WORKHOUR', key: 'YJ31_WH_PROD', pct: false, group: 'yj31' },
    { header: 'PRODUCTIVITY', key: 'YJ31_PROD', pct: true, group: 'yj31' },
    { header: 'SUB TOTAL YJ3-1', key: 'YJ31_SUBTOTAL', pct: true, group: 'yj31' },

    { header: 'YJ3 TOTAL', key: 'YJ3_TOTAL', pct: true, group: 'none' },
    { header: 'GRAND TOTAL', key: 'GRAND_TOTAL', pct: true, group: 'none' },
  ]

  const totalCols = 1 + dataCols.length // + WORK DATE

  // ── Lebar kolom ──
  sheet.getColumn(1).width = 16
  dataCols.forEach((c, i) => {
    sheet.getColumn(i + 2).width = c.header.startsWith('SUB TOTAL') || c.header.includes('TOTAL') ? 14 : 11
  })

  const groupBg = { yj1: C.slate600, yj2: C.slate600, yj3: C.red700, yj31: C.red700, none: C.slate600 }
  const groupBgRow2 = { yj1: C.slate700, yj2: C.slate700, yj3: C.red800, yj31: C.red800, none: C.slate700 }
  const groupBgRow3 = { yj1: C.slate700, yj2: C.slate700, yj3: C.red900, yj31: C.red900, none: C.slate700 }

  // ── Row 1: WORK DATE (rowspan3) + grup besar YJ1/YJ2/YJ3/YJ3-1 (colspan) + YJ3 TOTAL/GRAND TOTAL (rowspan3) ──
  const r1 = sheet.getRow(1)
  r1.height = 22
  sheet.mergeCells(1, 1, 3, 1)
  headerCell(r1.getCell(1), C.slate800)
  r1.getCell(1).value = 'WORK DATE'

  const groupSpans: { label: string; group: keyof typeof groupBg; span: number }[] = [
    { label: 'YJ1', group: 'yj1', span: 7 },
    { label: 'YJ2', group: 'yj2', span: 7 },
    { label: 'YJ3', group: 'yj3', span: 7 },
    { label: 'YJ3-1', group: 'yj31', span: 4 },
  ]
  let col = 2
  groupSpans.forEach(g => {
    sheet.mergeCells(1, col, 1, col + g.span - 1)
    const cell = r1.getCell(col)
    headerCell(cell, groupBg[g.group])
    cell.value = g.label
    col += g.span
  })
  // YJ3 TOTAL & GRAND TOTAL (rowspan 3, di kolom terakhir)
  sheet.mergeCells(1, col, 3, col)
  headerCell(r1.getCell(col), C.slate600)
  r1.getCell(col).value = 'YJ3 TOTAL'
  sheet.mergeCells(1, col + 1, 3, col + 1)
  headerCell(r1.getCell(col + 1), C.slate600)
  r1.getCell(col + 1).value = 'GRAND TOTAL'

  // ── Row 2: sub-grup PROD.1 / PROD.2 / SUB TOTAL ──
  const r2 = sheet.getRow(2)
  r2.height = 20
  col = 2
  const subSpans = [
    { label: 'YJ1 PROD.1', group: 'yj1' as const, span: 3 },
    { label: 'YJ1 PROD.2', group: 'yj1' as const, span: 3 },
    { label: 'SUB TOTAL YJ1', group: 'yj1' as const, span: 1, rowspan: true },
    { label: 'YJ2 PROD.1', group: 'yj2' as const, span: 3 },
    { label: 'YJ2 PROD.2', group: 'yj2' as const, span: 3 },
    { label: 'SUB TOTAL YJ2', group: 'yj2' as const, span: 1, rowspan: true },
    { label: 'YJ3 PROD.1', group: 'yj3' as const, span: 3 },
    { label: 'YJ3 PROD.2', group: 'yj3' as const, span: 3 },
    { label: 'SUB TOTAL YJ3', group: 'yj3' as const, span: 1, rowspan: true },
    { label: 'YJ3-1 PROD', group: 'yj31' as const, span: 3 },
    { label: 'SUB TOTAL YJ3-1', group: 'yj31' as const, span: 1, rowspan: true },
  ]
  subSpans.forEach(s => {
    if (s.rowspan) {
      sheet.mergeCells(2, col, 3, col)
    } else {
      sheet.mergeCells(2, col, 2, col + s.span - 1)
    }
    const cell = r2.getCell(col)
    headerCell(cell, groupBgRow2[s.group], { textColor: C.slateText, size: 9 })
    cell.value = s.label
    col += s.span
  })

  // ── Row 3: OUTPUT / WORKHOUR / PRODUCTIVITY (hanya untuk kolom yang belum di-merge dari row2) ──
  const r3 = sheet.getRow(3)
  r3.height = 18
  dataCols.forEach((c, i) => {
    const colIdx = i + 2
    // Skip kolom SUB TOTAL (sudah di-merge rowspan dari row2)
    if (c.header.startsWith('SUB TOTAL')) return
    const cell = r3.getCell(colIdx)
    headerCell(cell, groupBgRow3[c.group as keyof typeof groupBgRow3], { textColor: C.slateTextDim, size: 8.5 })
    cell.value = c.header
  })

  // ── Data rows ──
  rows.forEach(r => {
    const isTotal = String(r.WORK_DATE ?? '').toUpperCase() === 'TOTAL'
    const rowValues: any[] = [r.WORK_DATE]
    dataCols.forEach(c => {
      const raw = r[c.key]
      rowValues.push(raw === null || raw === undefined || raw === 0 ? null : raw)
    })
    const row = sheet.addRow(rowValues)
    row.height = 18

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.border = borderAll()
      if (colNumber === 1) {
        cell.alignment = { vertical: 'middle', horizontal: 'left' }
        return
      }
      const dc = dataCols[colNumber - 2]
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
      if (dc?.pct) cell.numFmt = PCT_FMT
      else cell.numFmt = NUM_FMT

      if (dc && (dc.group === 'yj3' || dc.group === 'yj31')) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.redTint } }
      }
      if (dc && dc.header.startsWith('SUB TOTAL')) {
        cell.font = { bold: true }
      }
      if (colNumber === totalCols || colNumber === totalCols - 1) {
        cell.font = { bold: true }
      }
    })

    if (isTotal) {
      row.eachCell({ includeEmpty: true }, cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.blueTint } }
        cell.font = { bold: true, color: { argb: C.blueText } }
      })
    }
  })
}

// ══════════════════════════════════════════════════════════════════════════
// Entry point
// ══════════════════════════════════════════════════════════════════════════
export async function exportProdExcel(
  rows: any[],
  tab: TabType,
  filename: string
): Promise<void> {
  if (!rows.length) return

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Productivity System'
  workbook.created = new Date()

  if (tab === 'DATA') {
    buildDataSheet(workbook, rows)
  } else {
    buildSummarySheet(workbook, rows)
  }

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