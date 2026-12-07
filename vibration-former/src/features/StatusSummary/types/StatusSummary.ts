export interface CBStatusRow {
  DEVICE_ID: number
  Machine_Name: string
  LAST_BUTTON: string | null
  LAST_PING: string | null
  STATUS: 'ACTIVE' | 'NO DATA' | 'DEAD'
}