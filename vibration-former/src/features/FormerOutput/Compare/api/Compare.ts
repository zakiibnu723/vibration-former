import { BASE_API_URL2 } from '@/config/api'
import type { CompareResponse } from '@/features/FormerOutput/Compare/types/Compare'

/**
 * Mengambil data perbandingan Output Manual vs Output CB,
 * lewat endpoint ASMX FO_WEB_COMPARE_MANUAL_CB yang membungkus
 * SP [dbo].[FO_WEB_COMPARE_MANUAL_CB].
 *
 * Parameter:
 *  - factoryA   → @FactoryA  (factory utama, juga penentu connection string)
 *  - factoryB   → @FactoryB  (factory pembanding, bisa sama dengan factoryA)
 *  - workDate   → @WorkDateA (format yyyy-MM-dd)
 *  - assemblyLine → @AssemblyLineA (filter line, kosong = semua line)
 */
export async function getCompareManualCb(
  factoryA: string,
  workDate: string,
  factoryB?: string,
  assemblyLine?: string
): Promise<CompareResponse> {
  if (!workDate) throw new Error('workDate wajib diisi')
  const factory1 = factoryA === 'YONGJIN 3-1' ? 'YONGJIN 3' : factoryA
  const url =
    `${BASE_API_URL2}/FO_WEB_COMPARE_MANUAL_CB` +
    `?FACTORYA=${encodeURIComponent(factory1)}` +
    `&FACTORYB=${encodeURIComponent(factoryB || factory1)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&AssembleLine=${encodeURIComponent(assemblyLine || '')}`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch compare data')
  return res.json()
}

/**
 * Export data Compare ke Excel menggunakan SheetJS.
 * Tiap baris diekspor flat dengan prefix OM_ / OC_ sebagai nama kolom.
 */

export async function exportCompareExcel(
  rows: any[],
  filename: string
): Promise<void> {
  const ExcelJS = (await import('exceljs')).default

  const wb = new ExcelJS.Workbook()
  wb.creator = 'Compare Export'
  wb.created = new Date()

  const ws = wb.addWorksheet('Compare', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 3 }], // Freeze sampai kolom ke-2 (Machine Master)
  })

  const FONT = 'Calibri'
  const COLOR = {
    title: 'FF0F172A',      // slate-900
    master: 'FF1E293B',     // slate-800
    omGroup: 'ff134e4a',    // teal-900
    omHead: 'ff0f766e',     // teal-700 
    omTextHead: 'FF1E293B', // slate-800
    omRow: 'FFF8FAFC',      // slate-50 (Default row background)
    ocGroup: 'FF064E3B',    // emerald-950
    ocHead: 'ff047857',     // emerald-700 
    ocTextHead: 'FF1E293B', // slate-800
    border: 'FFCBD5E1',     // slate-300
    breakBorder: 'FF475569',// slate-600
    white: 'FFFFFFFF',
    
    // Highlight data jika ada selisih (Meniru bg-amber-500/10 dan text-amber-400 di UI)
    diffBg: 'FFFEF3C7',     // amber-100
    diffText: 'FF92400E',   // amber-800
  }

  const fieldDefs = [
    { h: 'WORK SHIFT', w: 12 },
    { h: 'MACHINE', w: 14 },
    { h: 'NIK', w: 14 },
    { h: 'OPERATOR', w: 22 },
    { h: 'STYLE', w: 16 },
    { h: 'PART', w: 14 },
    { h: 'FILE NO', w: 14 },
    { h: 'PO NUMBER', w: 16 },
    { h: 'OUTPUT', w: 12 },
    { h: 'ACTUAL WORKING', w: 16 },
    { h: 'TIME SMV', w: 12 },
    { h: 'PRODUCTIVITY', w: 15 },
    { h: 'ASSEMBLY LINE', w: 16 },
  ]

  const ocCols = [...fieldDefs]
  const omCols = [...fieldDefs]
  const masterCols = [{ h: 'MACHINE MASTER', w: 24 }]

  const allCols = [...masterCols, ...ocCols, ...omCols]
  const totalCols = allCols.length
  ws.columns = allCols.map(c => ({ width: c.w }))

  // ── Row 1: Judul ──
  ws.mergeCells(1, 1, 1, totalCols)
  const titleCell = ws.getCell(1, 1)
  titleCell.value = `PERBANDINGAN DATA — ${filename.replace(/_/g, ' ')}`
  titleCell.font = { name: FONT, bold: true, size: 13, color: { argb: COLOR.white } }
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR.title } }
  ws.getRow(1).height = 28

  // ── Row 2 & 3: Header ──
  ws.mergeCells(2, 1, 3, 1)
  ws.mergeCells(2, 2, 2, 1 + ocCols.length)
  ws.mergeCells(2, 2 + ocCols.length, 2, 1 + ocCols.length + omCols.length)

  ws.getCell(2, 1).value = 'MACHINE MASTER'
  ws.getCell(2, 2).value = '📊 DATA FROM CB'
  ws.getCell(2, 2 + ocCols.length).value = '📝 DATA FROM MANUAL'

  ocCols.forEach((c, i) => (ws.getCell(3, 2 + i).value = c.h))
  omCols.forEach((c, i) => (ws.getCell(3, 2 + ocCols.length + i).value = c.h))

  for (let col = 1; col <= totalCols; col++) {
    const isMaster = col <= 1
    const isOc = !isMaster && col <= 1 + ocCols.length
    
    const groupBg = isMaster ? COLOR.master : isOc ? COLOR.ocGroup : COLOR.omGroup
    const headBg = isMaster ? COLOR.master : isOc ? COLOR.ocHead : COLOR.omHead
    //const textHeadColor = isMaster ? COLOR.white : isOc ? COLOR.ocTextHead : COLOR.omTextHead
    const textHeadColor = COLOR.white 

    const g = ws.getCell(2, col)
    const h = ws.getCell(3, col)
    
    g.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: groupBg } }
    h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headBg } }
    
    ;[g, h].forEach(cell => {
      cell.font = { name: FONT, bold: true, size: 10, color: { argb: textHeadColor } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        top: { style: 'thin', color: { argb: COLOR.border } },
        left: { style: 'thin', color: { argb: COLOR.border } },
        right: { style: 'thin', color: { argb: COLOR.border } },
        bottom: { style: 'thin', color: { argb: COLOR.border } },
      }
    })
  }
  ws.getRow(2).height = 22
  ws.getRow(3).height = 22

  // ── Data rows ──
  let prevJoinLine: any = undefined
  
  rows.forEach((r, idx) => {
    const excelRow = 4 + idx

    // Perhitungan omProductivity diselaraskan dengan UI Komponen
    const rawOmProductivity = r.OM_NEWPRODUCTIVITY ? ((r.OM_NEWPRODUCTIVITY / (r.OM_ActualWorking || 1)) * 100) : 0
    const rawOcProductivity = r.OC_PRODUCTIVITY ?? 0

    const omProd = rawOmProductivity ? rawOmProductivity / 100 : null
    const ocProd = rawOcProductivity ? rawOcProductivity / 100 : null

    // Struktur array values mapping tepat 27 kolom (1 Master + 13 OC + 13 OM)
    const rawValues = [
      r.MachineMasterName ?? null,
      // OC Data
      r.OC_WorkShift, r.OC_LineMachineName, r.OC_EMPL_NMBR, r.OC_OPR_NAME,
      r.OC_Col_Style, r.OC_Part, r.OC_Col_FileNo, r.OC_PO_NO,
      r.OC_Col_Output, r.OC_ActualWorking, r.OC_Col_TimeSMV, ocProd,
      r.OC_Col_LineAssembly,
      // OM Data
      r.OM_WorkShift, r.OM_NOMACHINE, r.OM_EMPL_NMBR, r.OM_OPR_NAME,
      r.OM_Col_Style, r.OM_Part, r.OM_Col_FileNo, r.OM_PO_NUMBER,
      r.OM_TotalOutputSew, r.OM_ActualWorking, r.OM_Col_TimeSMV, omProd,
      r.OM_ASSEMBLY_LINE
    ]

    const row = ws.getRow(excelRow)
    // Tampilkan data, jika bernilai null/undefined/kosong ubah jadi '-' agar presisi seperti UI
    row.values = rawValues.map(v => (v === null || v === undefined || v === '') ? '-' : v)

    // Deteksi batas antar mesin (isMachineBreak)
    const isBreak = prevJoinLine !== undefined && prevJoinLine !== r.JOIN_LINE
    prevJoinLine = r.JOIN_LINE

    // Logic perbandingan antar cell OC dan OM
    const checkDiff = (omVal: any, ocVal: any) => {
      const cleanOm = omVal === null || omVal === undefined ? '' : String(omVal).trim()
      const cleanOc = ocVal === null || ocVal === undefined ? '' : String(ocVal).trim()
      return cleanOm !== cleanOc
    }

    // Array indikator kecocokan data (mapping index kolom 2 s.d 14 ke pasangannya di 15 s.d 27)
    const diffMap: { [key: number]: boolean } = {
      2: checkDiff(r.OM_WorkShift, r.OC_WorkShift),
      3: checkDiff(r.OM_NOMACHINE, r.OC_LineMachineName),
      4: checkDiff(r.OM_EMPL_NMBR, r.OC_EMPL_NMBR),
      5: checkDiff(r.OM_OPR_NAME, r.OC_OPR_NAME),
      6: checkDiff(r.OM_Col_Style, r.OC_Col_Style),
      7: checkDiff(r.OM_Part, r.OC_Part),
      8: checkDiff(r.OM_Col_FileNo, r.OC_Col_FileNo),
      9: checkDiff(r.OM_PO_NUMBER, r.OC_PO_NO),
      10: checkDiff(r.OM_TotalOutputSew, r.OC_Col_Output),
      11: checkDiff(r.OM_ActualWorking, r.OC_ActualWorking),
      12: checkDiff(r.OM_Col_TimeSMV, r.OC_Col_TimeSMV),
      13: checkDiff(rawOmProductivity.toFixed(2), rawOcProductivity.toFixed(2)), // bandingkan string terformat
      14: checkDiff(r.OM_ASSEMBLY_LINE, r.OC_Col_LineAssembly),
    }

    for (let col = 1; col <= totalCols; col++) {
      const cell = row.getCell(col)
      const isMaster = col === 1
      const isOc = !isMaster && col <= 1 + ocCols.length
      
      // Cari status perbedaan data berdasarkan mapping grup kolom
      const hasDiff = isMaster ? false : (isOc ? diffMap[col] : diffMap[col - 13])

      cell.font = { 
        name: FONT, 
        size: 10,
        color: { argb: hasDiff ? COLOR.diffText : 'FF000000' },
        bold: hasDiff ? true : false
      }

      cell.alignment = {
        vertical: 'middle',
        horizontal: isMaster ? 'left' : (typeof rawValues[col - 1] === 'number' ? 'right' : 'center'),
      }

      // Warna background conditional
      let cellBg = isMaster ? 'FFFFFFFF' : (isOc ? 'FFECFDF5' : 'FFF0F9FF') // Default Soft Emerald/Sky bg
      if (hasDiff) {
        cellBg = COLOR.diffBg // Ganti ke Amber jika data berbeda
      }

      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: cellBg },
      }

      cell.border = {
        top: { style: isBreak ? 'medium' : 'thin', color: { argb: isBreak ? COLOR.breakBorder : COLOR.border } },
        left: { style: 'thin', color: { argb: COLOR.border } },
        right: { style: 'thin', color: { argb: COLOR.border } },
        bottom: { style: 'thin', color: { argb: COLOR.border } },
      }

      // Formatting Tipe Data
      if (col === 13 || col === 26) {
        if (cell.value !== '-') cell.numFmt = '0.00%'
      } else if (typeof rawValues[col - 1] === 'number') {
        cell.numFmt = '#,##0.00'
      }
    }

    row.height = 20
  })

  // Garis tebal pemisah vertikal antar grup OM/OC & Master
  const lastRow = 3 + rows.length
  for (let rowNum = 2; rowNum <= lastRow; rowNum++) {
    const borderOc = ws.getCell(rowNum, 2).border || {}
    ws.getCell(rowNum, 2).border = { 
      ...borderOc, 
      left: { style: 'medium', color: { argb: 'FF047857' } } 
    }
    
    const borderOm = ws.getCell(rowNum, 2 + ocCols.length).border || {}
    ws.getCell(rowNum, 2 + ocCols.length).border = { 
      ...borderOm, 
      left: { style: 'medium', color: { argb: 'FF0369A1' } } 
    }
  }

  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: totalCols } }

  // ── Trigger Download Excel ──
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.xlsx`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}