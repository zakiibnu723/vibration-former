export interface QCCompareRow {
  LINE: string
  PO_NO: string
  Col_Style: string
  Col_Color: string
  Col_WorkDate: string

  Former_Output: number
  Former_Output_Manual: number

  OutputTTL: number
  Total_QC_Pass: number
  Col_ProdQty_Sum: number
  Accum: number
  HASIL: number
  HASIL_Manual: number
  StockResult: number
  StockFor: number
  Tot_Incoming: number

  STATUS: 'NEED TO CHECK' | 'BALANCED' | 'OK'

  COutputMIN: number
  MOutputMIN: number
}

export interface QCCompareDetailRow {
  no: number
  DATABY: 'MANUAL' | 'CB'
  Col_Officecode: string
  ASSEMBLY_LINE: string
  Col_WorkShift: 'DAY' | 'NIGHT'
  NOMACHINE: string
  Sewing: string
  EMPL_NMBR: string
  OPR_NAME: string
  Col_Buyer: string
  Col_Style: string
  Part: string
  ActualWorking: number
  TotalOutputSew: number
  WorkDay: string
  Col_Type: string
  Col_FileNo: string
  Col_Color: string
  Col_OrderQty: number
  Col_ProdQty: number
  Col_TimeSMV: number
  PO_NUMBER: string
  NEWPRODUCTIVITY: number
  SPLITID: number
  M_OUTPUTMANUAL: number
  C_OUTPUTCB : number
  // kolom tambahan dari JOIN ke TABLE_AUTOMACHINE (TA.*) — skema belum diketahui
  [key: string]: unknown
}