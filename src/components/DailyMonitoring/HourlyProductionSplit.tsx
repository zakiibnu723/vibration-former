import type React from "react"
import HourlyProductionSection from "./HourlyProductionSection"
import type { HourlySlot } from "./HourlyProductionSection"
import ShiftTargetCard from "./ShiftTargetCard"

interface HourlySplitProps {
  slots: HourlySlot[]
  dayTarget: number
  nightTarget: number
  dayOutput: number
  nightOutput: number
  isToday: boolean

  realtimeTarget: number | null
  realtimeShift: "SIANG" | "MALAM" | "-"
  workDate: string
}

/**
 * Helper: cek apakah jam termasuk jam istirahat
 */
const isBreakHour = (
  hour: number,
  _isFriday: boolean,
  shift: "DAY" | "NIGHT",
) => {
  if (shift === "DAY") {
    // Break penuh hanya jam 12 (termasuk Jumat)
    return hour === 12
  }

  // Shift malam: 00:00 - 01:00
  return hour === 0
}


const HourlyProductionSplit: React.FC<HourlySplitProps> = ({
  slots,
  dayTarget,
  nightTarget,
  dayOutput,
  nightOutput,
  isToday,
  realtimeTarget,
  realtimeShift,
  workDate,
}) => {
  const parseHour = (label: string) =>
    parseInt(label.split(":")[0], 10)

  // Deteksi hari Jumat
  const isFriday = new Date(workDate).getDay() === 5

  const daySlots = slots
  .filter((s) => {
    const h = parseHour(s.label)
    if (h < 7 || h > 17) return false
    if (isBreakHour(h, isFriday, "DAY")) return false
    return true
  })
  .map((s) => {
    const h = parseHour(s.label)

    // 👇 BADGE KHUSUS JUMAT JAM 11
    if (isFriday && h === 11) {
      return {
        ...s,
        badge: "30m",
      }
    }

    return s
  })


  // ▸ NIGHT SHIFT (19–05) + EXCLUDE BREAK
  const nightSlots = slots.filter((s) => {
    const h = parseHour(s.label)
    const isNightHour = h >= 19 || h <= 5
    if (!isNightHour) return false
    if (isBreakHour(h, isFriday, "NIGHT")) return false
    return true
  })


  const getActiveHoursFromOutput = (shiftSlots: HourlySlot[]) => {
    const nonZeroCount = shiftSlots.filter(s => s.value > 0).length
    return nonZeroCount > 0 ? nonZeroCount : 1
  }

  const activeDayHours = getActiveHoursFromOutput(daySlots)
  const activeNightHours = getActiveHoursFromOutput(nightSlots)

  const avgDay =
    activeDayHours > 0
      ? Number((dayOutput / activeDayHours).toFixed(1))
      : 0

  const avgNight =
    activeNightHours > 0
      ? Number((nightOutput / activeNightHours).toFixed(1))
      : 0

  const dayRealtime =
    realtimeShift === "SIANG" ? realtimeTarget : null

  const nightRealtime =
    realtimeShift === "MALAM" ? realtimeTarget : null

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* DAY SHIFT */}
      <div>
        <HourlyProductionSection
          title="Day Hourly Production (07:00–18:00)"
          slots={daySlots}
        />

        <ShiftTargetCard
          title="Day Shift Summary"
          target={dayTarget}
          output={dayOutput}
          avgHourly={avgDay}
          showRealtime={isToday}
          realtimeTarget={dayRealtime}
        />
      </div>

      {/* NIGHT SHIFT */}
      <div>
        <HourlyProductionSection
          title="Night Hourly Production (19:00–06:00)"
          slots={nightSlots}
        />

        <ShiftTargetCard
          title="Night Shift Summary"
          target={nightTarget}
          output={nightOutput}
          avgHourly={avgNight}
          showRealtime={isToday}
          realtimeTarget={nightRealtime}
        />
      </div>
    </div>
  )
}

export default HourlyProductionSplit
