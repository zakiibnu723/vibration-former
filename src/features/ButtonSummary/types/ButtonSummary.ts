export interface ButtonSummaryRow {
  DEVICE_ID: number
  Machine_Name: string

  TSS_NIK?: string | null
  TSS_NAME?: string | null
  TSM_NIK?: string | null
  TSM_NAME?: string | null

  JAM: string
  QTY_BUTTON: number
  QTY_VIBRASI: number
  DATA_DIFFERENCES: number
  WORK_STATUS: string
  REMARK?: string
}

export interface ButtonSummaryRow2 {
  Col_Line: string
  DEVICE_ID: number
  Machine_Name: string
  STYLE?: string
  PART?: string
  SIZE?: string
  PO_NO?: string

  SHIFT_NAME: 'DAY' | 'NIGHT'

  OPERATOR_NIK: string
  OPERATOR_NAME: string

  QtyManual: number
  TOTAL_BUTTON: number
  AVG_BUTTON: number
  TARGET_BUTTON: number
  TARGET_PER_HOUR: number
  TARGET_BUTTON_SCHEDULE?: number
  TARGET_PER_HOUR_SCHEDULE?: number

  ACHIEVEMENT: number

  WORK_STATUS: string

  TARGET_BUTTON_ORIGINAL?: number
  TARGET_PER_HOUR_ORIGINAL?: number
  ACHIEVEMENT_ORIGINAL?: number
  QTYMANUALINPUT?: number
  ACTUALWORKING?: number
  IDROW?: string
  OFFICE?: string
  KETERANGAN?: string
  WORKDATE?:string
  PQTY?: number
}

// New API response types
export interface ColumnDefinition {
  name: string
  type: string
}

export interface RecordData {
  idrow: string
  office_code: string
  office_name: string
  line_assembly: string
  line_assembly_name: string
  line_machine: string
  line_machine_name: string
  buyer: string
  order_no: string
  po_no: string
  file_no: string
  style_no: string
  season: string
  color: string
  size: string
  work_date: string
  crd: string
  start_sew: string
  end_sew: string
  order_qty: number
  prod_qty: number
  output_qty: number
  output_qty_manual: number
  actualworking: number
  balance_qty: number
  daily_target: number
  hourly_target: number
  daily_target_schedule?: number
  hourly_target_schedule?: number
  productivity: number
  achievement: number
  mc: number
  rpm: number
  smv: number
  operator_id: string
  operator_name: string
  sewing_shift: string
  work_shift: string
  part: string
  module_part: string
  remark: string
  raw_data: any
  smv_original?: number
  hourly_target_original?: number
  daily_target_original?: number
  productivity_original?: number
  productivity_system_original?: number
  keterangan?:string
}

export interface ShiftData {
  shift: string
  total_output: number
  total_target: number
  total_balance: number
  avg_productivity: number
  records: RecordData[]
}

export interface MachineData {
  machine_name: string
  machine_no: string
  total_records: number
  shifts: ShiftData[]
}

export interface ButtonSummaryResponse {
  status: string
  total_rows: number
  total_machines: number
  columns: ColumnDefinition[]
  data: MachineData[]
}