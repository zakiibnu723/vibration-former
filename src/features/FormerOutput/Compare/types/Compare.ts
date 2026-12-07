// =====================================================================================
// Types untuk fitur Compare Manual vs CB (Output Manual vs Output CB)
// Sumber data: SP FO_WEB_COMPARE_MANUAL_CB
// =====================================================================================

/**
 * Satu baris hasil SP FO_WEB_COMPARE_MANUAL_CB.
 * Setiap baris berisi data dari dua sumber sekaligus (FULL OUTER JOIN):
 *  - Prefix OM_  → Output Manual (dari tabel DailyOutput / FO_RECORDING)
 *  - Prefix OC_  → Output CB (dari tabel CB / monitoring)
 *  - Tanpa prefix → data Master Machine (MachineMasterName, MachineMasterNo, JOIN_LINE, JOIN_SEQ)
 */
export interface CompareRow {
  // ── Master Machine ──────────────────────────────────────────────────────────
  MachineMasterName?: string    // TABLE_AUTOMACHINE.LINE
  MachineMasterNo?: string      // TABLE_AUTOMACHINE.NOLINE
  JOIN_LINE?: string
  JOIN_SEQ?: number

  // ── OUTPUT MANUAL (OM) ──────────────────────────────────────────────────────
  OM_WorkShift?: string
  OM_NOMACHINE?: string
  OM_Sewing?: string
  OM_EMPL_NMBR?: string
  OM_OPR_NAME?: string
  OM_Col_Buyer?: string
  OM_Col_Style?: string
  OM_Part?: string
  OM_ActualWorking?: number
  OM_TotalOutputSew?: number
  OM_WorkDay?: number
  OM_Remark?: string
  OM_Col_Type?: string
  OM_ColRowId?: number
  OM_Col_FileNo?: string
  OM_Col_Color?: string
  OM_Col_OrderQty?: number
  OM_Col_ProdQty?: number
  OM_Col_GroupNo?: number
  OM_Empl_Proc_Id?: number
  OM_Col_OfficeCode2?: string
  OM_ASSEMBLY_LINE?: string
  OM_Col_TimeSMV?: number
  OM_DetID?: number
  OM_PO_NUMBER?: string
  OM_NEWPRODUCTIVITY?: number
  OM_SPLITID?: number
  OM_ETC_VALUE?: number

  // ── OUTPUT CB (OC) ─────────────────────────────────────────────────────────
  OC_WorkShift?: string
  OC_LineMachineName?: string
  OC_Sewing?: string
  OC_EMPL_NMBR?: string
  OC_OPR_NAME?: string
  OC_Col_Buyer?: string
  OC_Col_Style?: string
  OC_Part?: string
  OC_ActualWorking?: number
  OC_Col_Output?: number
  OC_Col_WorkDay?: number
  OC_Remark?: string
  OC_Col_Type?: string
  OC_Col_LineAssembly?: string
  OC_Col_FileNo?: string
  OC_Col_Color?: string
  OC_Col_OrderQty?: number
  OC_Col_ProdQty?: number
  OC_Col_AutoNo?: string
  OC_IDRow?: number
  OC_Col_Officecode?: string
  OC_Col_LineAssemblyeName?: string
  OC_Col_TimeSMV?: number
  OC_DetID?: number
  OC_PO_NO?: string
  OC_PRODUCTIVITY?: number
  OC_SplitId?: number
  OC_KET?: string
}

export interface CompareResponse {
  status: string
  total_rows: number
  data: CompareRow[]
}
