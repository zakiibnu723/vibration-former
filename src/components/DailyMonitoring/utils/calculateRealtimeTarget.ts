export function calculateRealtimeTargetByRuntime({
  runtimeMinutes,
  ratePerMinute,
  maxTarget,
  shift,
}: {
  runtimeMinutes: number
  ratePerMinute: number
  maxTarget: number
  shift: "SIANG" | "MALAM"
}): {
  shift: "SIANG" | "MALAM"
  realtimeTarget: number
} {
  return {
    shift,
    realtimeTarget: Math.min(
      Math.floor(runtimeMinutes * ratePerMinute),
      maxTarget
    ),
  }
}
