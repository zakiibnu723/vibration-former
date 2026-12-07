export interface DailyFilterValues {
  workDate: string
  factory: string
  factory2?: string
}

export interface MachineSummary {
  id: string
  machineName: string

  dayTarget: number
  dayQtyVibration: number
  dayRatioOperation: number

  nightTarget: number
  nightQtyVibration: number
  nightRatioOperation: number
}

export interface OperatorInfo {
  id: string
  nik: string
  name: string
  shift: 'SIANG' | 'MALAM'
}


export type MachineOperatorDetail = {
  SHIFT: string
  Col_Line: string
  NIK: string
  OPERATOR_NAME: string
  STYLE: string
  Part: string
  WORKDAY: number
}