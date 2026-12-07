import * as XLSX from "xlsx-js-style"
import { saveAs } from "file-saver"
import type { ButtonSummaryRow2 } from "@/features/ButtonSummary/types/ButtonSummary"

const borderStyle = {
  top: { style: "thin" },
  bottom: { style: "thin" },
  left: { style: "thin" },
  right: { style: "thin" }
}

const headerStyle = {
  font: { bold: true, color: { rgb: "FFFFFF" } },
  alignment: { horizontal: "center", vertical: "center" },
  fill: { fgColor: { rgb: "1E293B" } },
  border: borderStyle
}

const getPrdColor = (prd: number) => {
  if (prd >= 100) return "BBF7D0"
  if (prd >= 70) return "FEF08A"
  return "FECACA"
}

export const exportButtonSummaryExcel = (
  rows: ButtonSummaryRow2[],
  filename: string,
) => {

  const header = [
    "LINE",
    "DEVICE",
    "MACHINE",
    "STYLE",
    "PANEL",
    "SIZE",
    "PO NO",
    "SHIFT",
    "OPERATOR",
    "OUTPUT MANUAL",
    "OUTPUT",
    "OUTPUT/H",
    "TARGET",
    "TARGET/H",
    "TARGET (SCH)",
    "TARGET/H (SCH)",
    "PRD (%)",
    "TARGET (REAL)",
    "TARGET/H (REAL)",
    "PRD (REAL) %",
  ]

  const groupedList: any[] = []
  const groupedMap = new Map<number, any>()

  rows.forEach((r) => {
    const key = r.DEVICE_ID
    if (!groupedMap.has(key)) {
      const newGroup = {
        line: r.Col_Line,
        device: r.DEVICE_ID,
        machine: r.Machine_Name,
        style: r.STYLE ?? "",
        rows: [] as ButtonSummaryRow2[]
      }
      groupedMap.set(key, newGroup)
      groupedList.push(newGroup)
    }
    groupedMap.get(key).rows.push(r)
  })

  const data: any[] = []

  groupedList.forEach((group: any) => {
    group.rows.forEach((r: any, i: number) => {
      data.push([
        i === 0 ? group.line : "",
        i === 0 ? group.device : "",
        i === 0 ? group.machine : "",
        i === 0 ? group.style : "",
        r.PART ?? '-',
        r.SIZE ?? '-',
        r.PO_NO ?? '-',
        r.SHIFT_NAME,
        `${r.OPERATOR_NIK} ${r.OPERATOR_NAME}`,
        r.QtyManual ?? 0,
        r.TOTAL_BUTTON,
        r.AVG_BUTTON,
        r.TARGET_BUTTON,
        r.TARGET_PER_HOUR,
        r.TARGET_BUTTON_SCHEDULE ?? '-',
        r.TARGET_PER_HOUR_SCHEDULE ?? '-',
        r.ACHIEVEMENT ?? 0,
        r.TARGET_BUTTON_ORIGINAL ?? '-',
        r.TARGET_PER_HOUR_ORIGINAL ?? '-',
        r.ACHIEVEMENT_ORIGINAL ?? 0,
      ])
    })
  })

  const ws = XLSX.utils.aoa_to_sheet([header, ...data])

  const prdColIndex = header.indexOf("PRD (%)")
  const targetSchColIndex = header.indexOf("TARGET (SCH)")
  const targetColIndex = header.indexOf("TARGET")

  const merges: any[] = []
  let startRow = 1

  groupedList.forEach((group: any) => {
    const rowCount = group.rows.length

    if (rowCount > 1) {
      merges.push(
        { s: { r: startRow, c: 0 }, e: { r: startRow + rowCount - 1, c: 0 } },
        { s: { r: startRow, c: 1 }, e: { r: startRow + rowCount - 1, c: 1 } },
        { s: { r: startRow, c: 2 }, e: { r: startRow + rowCount - 1, c: 2 } },
        { s: { r: startRow, c: 3 }, e: { r: startRow + rowCount - 1, c: 3 } }
      )
      // PANEL column (index 4) is not merged - individual per row
    }

    startRow += rowCount
  })

  ws["!merges"] = merges

  for (let c = 0; c < header.length; c++) {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c })]
    if (cell) cell.s = headerStyle
  }

  const totalRows = data.length + 1
  const totalCols = header.length

  for (let r = 1; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })]
      if (!cell) continue

      const value = data[r - 1][c]

      const style: any = {
        border: borderStyle,
        alignment: { horizontal: "center", vertical: "center" }
      }

      if (c === prdColIndex) {
        style.fill = { fgColor: { rgb: getPrdColor(Number(value)) } }
      }

      if (c === targetSchColIndex) {
        const targetValue = data[r - 1][targetColIndex]
        if (value !== '-' && targetValue !== '-') {
          if (Number(value) < Number(targetValue)) {
            style.fill = { fgColor: { rgb: "FECACA" } } // Red
          } else if (Number(value) > Number(targetValue)) {
            style.fill = { fgColor: { rgb: "BBF7D0" } } // Green
          }
        }
      }

      cell.s = style
    }
  }

  ws["!cols"] = [
    { wch: 18 }, // LINE
    { wch: 10 }, // DEVICE
    { wch: 18 }, // MACHINE
    { wch: 24 }, // STYLE
    { wch: 30 }, // PANEL
    { wch: 40 }, // SIZE
    { wch: 20 }, // PO NO
    { wch: 10 }, // SHIFT
    { wch: 24 }, // OPERATOR
    { wch: 14 }, // OUTPUT MANUAL
    { wch: 10 }, // OUTPUT
    { wch: 10 }, // OUTPUT/H
    { wch: 10 }, // TARGET
    { wch: 10 }, // TARGET/H
    { wch: 14 }, // TARGET (SCH)
    { wch: 14 }, // TARGET/H (SCH)
    { wch: 10 }, // PRD (%)
    { wch: 14 }, // TARGET (REAL)
    { wch: 14 }, // TARGET/H (REAL)
    { wch: 12 }, // PRD (REAL) %
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "ButtonSummary")

  const buffer = XLSX.write(wb, {
    bookType: "xlsx",
    type: "array"
  })

  saveAs(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }),
    `${filename}.xlsx`
  )
}