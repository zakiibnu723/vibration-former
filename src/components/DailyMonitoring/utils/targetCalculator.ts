// targetCalculator.ts

export interface ShiftData {
  dailyTarget: number
  realtimeTarget?: number | null
  isRunning: boolean
  isFinished: boolean
}

export function calculateDailyRealtimeTarget(
  dayShift: ShiftData,
  nightShift: ShiftData
) {
  let target = 0

  // Day shift
  if (
    dayShift.isRunning &&
    typeof dayShift.realtimeTarget === "number"
  ) {
    target += dayShift.realtimeTarget
  } else if (dayShift.isFinished) {
    target += dayShift.dailyTarget ?? 0
  }

  // Night shift
  if (
    nightShift.isRunning &&
    typeof nightShift.realtimeTarget === "number"
  ) {
    target += nightShift.realtimeTarget
  }

  return target
}
