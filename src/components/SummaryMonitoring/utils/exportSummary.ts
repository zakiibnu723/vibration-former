import * as XLSX from 'xlsx-js-style'
import { saveAs } from 'file-saver'
import type { SummaryMonitoringRow } from '@/features/SummaryMonitoring/types/SummaryMonitoring'

const borderStyle = {
  top: { style: 'thin' },
  bottom: { style: 'thin' },
  left: { style: 'thin' },
  right: { style: 'thin' },
}

export const exportSummaryMonitoringExcel = (
  rows: SummaryMonitoringRow[],
  filename: string
) => {
 
  const data = rows.map((r) => [
    r.CBID,
    r.machine_name,

    // ===== DAY (10) =====
    r.TSS_NIK ?? '-',
    r.TSS_NAME ?? '-',
    r.TSS_BUYER ?? '-',
    r.TSS_STYLE ?? '-',
    r.TSS_PART ?? '-',
    r.TSS_MANUAL ?? '0',
    r.TSS_SET_ACRYLIC ?? '0',
    r.TSS_Vibration,
    r.TSS_QtyManual,
    r.TSS_QtyPanel,
    r.difTSSVibration,
    r.AkurasiTSSVibration,

    // ===== NIGHT (10) =====
    r.TSM_NIK ?? '-',
    r.TSM_NAME ?? '-',
    r.TSM_BUYER ?? '-',
    r.TSM_STYLE ?? '-',
    r.TSM_PART ?? '-',
    r.TSM_MANUAL ?? '0',  
    r.TSM_SET_ACRYLIC ?? '0', 
    r.TSM_Vibration,
    r.TSM_QtyManual,
    r.TSM_QtyPanel,
    r.difTSMVibration,
    r.AkurasiTSMVibration,

    // ===== SUMMARY (5) =====
    r.TOTAL_VIB,
    r.TOTAL_MANUAL,
    r.difSummary,
    r.AkurasiSummary,
    r.Remark ?? '',
  ])


  const header1 = [
    'CBID',
    'MACHINE',

    'DAY SHIFT', '', '', '', '', '', '', '', '', '', '',

    'NIGHT SHIFT', '', '', '', '', '', '', '', '', '', '',

    'SUMMARY', '', '', '', '',
  ]


 const header2 = [
  '',
  '',

  // DAY
  'NIK',
  'NAME',
  'BUYER',
  'STYLE',
  'PART',
  'MANUAL',
  'SET ACRYLIC',
  'VIB',
  'TOTAL MANUAL',
  'QTY PANEL',
  'DIFF',
  'ACC %',

  // NIGHT
  'NIK',
  'NAME',
  'BUYER',
  'STYLE',
  'PART',
  'MANUAL',
  'SET ACRYLIC',
  'VIB',
  'TOTAL MANUAL',
  'QTY PANEL',
  'DIFF',
  'ACC %',

  // SUMMARY
  'VIB',
  'MANUAL',
  'DIFF',
  'ACC %',
  'REMARK',
  ]



  const ws = XLSX.utils.aoa_to_sheet([
    header1,
    header2,
    ...data,
  ])

  ws['!merges'] = [
  { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } }, // CBID
  { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } }, // MACHINE

  { s: { r: 0, c: 2 },  e: { r: 0, c: 13 } }, // DAY (12)
  { s: { r: 0, c: 14 }, e: { r: 0, c: 25 } }, // NIGHT (12)
  { s: { r: 0, c: 26 }, e: { r: 0, c: 30 } }, // SUMMARY (5)
  ]


  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    fill: { fgColor: { rgb: '1E293B' } },
    border: {
      top: { style: 'thin' },
      bottom: { style: 'thin' },
      left: { style: 'thin' },
      right: { style: 'thin' },
    },
  }

  for (let r = 0; r <= 1; r++) {
    for (let c = 0; c <= 30; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })]
      if (cell) cell.s = headerStyle
    }
  }

  
  const getAccColor = (acc: number) => {
    if (acc >= 80) return 'C7F9CC'
    if (acc >= 20) return 'FEF08A'
    if (acc > 0) return 'FED7AA'
    return 'FECACA'
  }

  data.forEach((row, i) => {
    const r = i + 2
   const summaryAccCell =
  ws[XLSX.utils.encode_cell({ r, c: 29 })]

if (summaryAccCell) {
  summaryAccCell.s = {
    alignment: { horizontal: 'center' },
    fill: { fgColor: { rgb: getAccColor(Number(row[29])) } },
  }
}

  })

const totalCols = 31
const totalRows = data.length + 2 

for (let r = 2; r < totalRows; r++) {
  for (let c = 0; c < totalCols; c++) {
    const cell = ws[XLSX.utils.encode_cell({ r, c })]
    if (!cell) continue

    cell.s = {
      ...(cell.s || {}),
      border: borderStyle,
    }
  }
}

ws['!cols'] = [
  { wch: 10 }, // CBID
  { wch: 18 }, // MACHINE

  // DAY (12)
  { wch: 12 }, // NIK
  { wch: 18 }, // NAME
  { wch: 14 }, // BUYER
  { wch: 20 }, // STYLE
  { wch: 16 }, // PART
  { wch: 14 }, // MANUAL (DETAIL)
  { wch: 14 }, // SET ACRYLIC
  { wch: 10 }, // VIB
  { wch: 14 }, // TOTAL MANUAL
  { wch: 14 }, // QTY PANEL
  { wch: 10 }, // DIFF
  { wch: 12 }, // ACC %

  // NIGHT (12)
  { wch: 12 },
  { wch: 18 },
  { wch: 14 },
  { wch: 20 },
  { wch: 16 },
  { wch: 14 },
  { wch: 14 },
  { wch: 10 },
  { wch: 14 },
  { wch: 14 },
  { wch: 10 },
  { wch: 12 },

  // SUMMARY (5)
  { wch: 12 },
  { wch: 14 },
  { wch: 10 },
  { wch: 12 },
  { wch: 20 }, // REMARK
  ]



  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Summary Monitoring')

  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })

  saveAs(
    new Blob([buffer], {
      type:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `${filename}.xlsx`
  )
}
