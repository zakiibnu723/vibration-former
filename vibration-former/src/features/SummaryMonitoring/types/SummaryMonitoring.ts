export interface SummaryFilterValues {
  startDate: string
}

export interface SummaryMonitoringRow {
  CBID: string
  machine_name: string

  // ===== DAY =====
  TSS_NIK?: string
  TSS_NAME?: string

  TSS_BUYER?: string
  TSS_STYLE?: string
  TSS_PART?: string

  TSS_MANUAL?: string          // ⬅️ DETAIL (string "120; 0")
  TSS_SET_ACRYLIC?: string     // ⬅️ DETAIL

  TSS_QtyManual: number        // ⬅️ TOTAL (angka)
  TSS_Vibration: number
  TSS_QtyPanel?: number

  difTSSVibration: number
  AkurasiTSSVibration: number

  // ===== NIGHT =====
  TSM_NIK?: string
  TSM_NAME?: string

  TSM_BUYER?: string
  TSM_STYLE?: string
  TSM_PART?: string

  TSM_MANUAL?: string
  TSM_SET_ACRYLIC?: string

  TSM_QtyManual: number
  TSM_Vibration: number
  TSM_QtyPanel?: number

  difTSMVibration: number
  AkurasiTSMVibration: number

  // ===== SUMMARY =====
  TOTAL_VIB: number
  TOTAL_MANUAL: number
  difSummary: number
  AkurasiSummary: number

  Remark?: string
}


