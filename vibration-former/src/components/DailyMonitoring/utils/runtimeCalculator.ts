import type { HourlySlot } from "../HourlyProductionSection"

export function calculateRuntimeMinutesFromHourly(
  slots: HourlySlot[],
  now: Date,
  workDate: string,
  shift: "SIANG" | "MALAM"
) {
  let minutes = 0
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()

  const isFriday = new Date(`${workDate}T00:00:00`).getDay() === 5

  for (const slot of slots) {
    const hour = parseInt(slot.label.split(":")[0], 10)

    if (slot.value <= 0) continue

    // jam yang sudah lewat
    if (hour < currentHour) {
      minutes += getEffectiveMinutes(hour, isFriday, shift)
    }

    // jam berjalan
    else if (hour === currentHour) {
      const effective = getEffectiveMinutes(hour, isFriday, shift)
      minutes += Math.min(currentMinute, effective)
    }
  }

  return minutes
}


export function getEffectiveMinutes(
  hour: number,
  isFriday: boolean,
  shift: "SIANG" | "MALAM"
) {
  if (shift === "SIANG") {
    if (isFriday && hour === 11) return 30
    if (hour === 12) return 0
  }

  if (shift === "MALAM" && hour === 0) return 0

  return 60
}
