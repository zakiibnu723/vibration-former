export interface DailyOutputRow {
  Col_WorkDate?: string 
  Col_WorkShift?: string
  NOMACHINE: string
  Sewing: string
  SPEC?: string
  EMPL_NMBR?: string
  OPR_NAME?: string
  Col_Buyer?: string
  Col_Style?: string
  BUY?: string
  RPM?: string
  Part: string
  SetAcrylic?: string
  Col_Length?: string

  TimeSMV?: number
  Prep?: string
  HourlyTarget?: number
  DailyTarget?: number
  WorkHour?: number
  Col_WMin?: number
  Col_BrokenMachine?: number
  ActualWorking?: number
  TotalOutputSew?: number
  WorkDay?: number
  AcrylicPanel?: string
  Remark?: string
  ModulePart?: string
  Col_Type?: string

  ColRowId?: number
  Col_Line?: number
  Col_FileNo?: string
  Col_Color?: string
  Col_OrderQty?: number
  Col_ProdQty?: number
  Col_GroupNo?: number
  Empl_Proc_Id?: number
  Col_OfficeCode?: string

  ASSEMBLY_LINE: string
  Col_TimeSMV?: number
  DetID?: number
  PO_NUMBER?: string
  NEWPRODUCTIVITY?: number
  SPLITID?: number
  ETC_VALUE? : number
  HOUR_TARGETETC? : number
  DAILY_TARGETETC? : number
  OUTPUT_RATEETC? : number
}

export interface DailyOutputResponse {
  status: string
  total_rows: number
  data: DailyOutputRow[]
}
