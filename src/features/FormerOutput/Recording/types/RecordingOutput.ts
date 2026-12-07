export interface FormerOutputHourlySlots {
  '07:30_IN': number
  '07:30_OUT': number
  '08:00_IN': number
  '08:00_OUT': number
  '08:30_IN': number
  '08:30_OUT': number
  '09:00_IN': number
  '09:00_OUT': number
  '09:30_IN': number
  '09:30_OUT': number
  '10:00_IN': number
  '10:00_OUT': number
  '10:30_IN': number
  '10:30_OUT': number
  '11:00_IN': number
  '11:00_OUT': number
  '11:30_IN': number
  '11:30_OUT': number
  '12:00_IN': number
  '12:00_OUT': number
  '12:30_IN': number
  '12:30_OUT': number
  '13:00_IN': number
  '13:00_OUT': number
  '13:30_IN': number
  '13:30_OUT': number
  '14:00_IN': number
  '14:00_OUT': number
  '14:30_IN': number
  '14:30_OUT': number
  '15:00_IN': number
  '15:00_OUT': number
  '15:30_IN': number
  '15:30_OUT': number
  '16:00_IN': number
  '16:00_OUT': number
  '16:30_IN': number
  '16:30_OUT': number
  '17:00_IN': number
  '17:00_OUT': number
  '17:30_IN': number
  '17:30_OUT': number
  '18:00_IN': number
  '18:00_OUT': number
  '18:30_IN': number
  '18:30_OUT': number
  '19:00_IN': number
  '19:00_OUT': number
  '19:30_IN': number
  '19:30_OUT': number
  '20:00_IN': number
  '20:00_OUT': number
  '20:30_IN': number
  '20:30_OUT': number
  '21:00_IN': number
  '21:00_OUT': number
  '21:30_IN': number
  '21:30_OUT': number
}

/** Daftar urut slot jam, dipakai untuk render kolom tabel / detail jam secara konsisten. */
export const FORMER_OUTPUT_HOUR_SLOTS: string[] = [
  '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30',
  '20:00', '20:30', '21:00', '21:30',
]

/**
 * Satu baris hasil SP FO_RECORDING_VIEW (data flat, tidak nested).
 */
export interface FormerOutputRow extends FormerOutputHourlySlots {
  Col_WorkDate: string
  NAMELINE: string
  EMPL_NMBR: string
  OPR_NAME: string
  Col_Line: string
  NOMACHINE: string
  Col_Style?: string
  Col_FileNo?: string
  Col_Color?: string
  Col_OrderQty: number
  Col_ProdQty: number
  TARGET_HOUR: number

  Col_1DayTarget: number
  Col_WorkHour: number
  ColRowId: number
  DetID: number
  PO_NUMBER?: string
  Col_Type?: string
  COL_MODULENO?: string
  COL_SMVSEC?: number
  TIMESMV?: number
  Col_Schedule?: string
  Remark?: string
  Part: string
  ModulePart?: string
  Col_AvgSmv?: number

  SEWER?: number
  HELPER?: number
  TotalInput: number
  TotalOutputSew: number
  Col_WD?: number
  Col_WMin?: number
  Col_GroupNo?: string
  SPLITID?: string
  Empl_Proc_Id?: number

  NoUrut?: number
  FlagExistsAss?: number
  NOT_MACTHED?: number
  StatusAss?: string
}

/**
 * Bentuk response endpoint FO_FORMER_OUTPUT_RECORDING_VIEW.
 * Catatan: berbeda dari ButtonSummaryResponse, response ini FLAT
 * (tidak ada nesting machines > shifts > records).
 */
export interface FormerOutputResponse {
  status: string
  total_rows: number
  data: FormerOutputRow[]
}
