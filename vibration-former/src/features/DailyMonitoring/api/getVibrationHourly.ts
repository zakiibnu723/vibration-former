import { BASE_API_URL2 } from '@/config/api'

export async function getVibrationHourly(
  officeCode: string,
  workDate: string,
  cbid: string
) {
  const url =
    `${BASE_API_URL2}/GetVibrationHourly` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&startDate=${encodeURIComponent(workDate)}` +
    `&endDate=${encodeURIComponent(workDate)}` +
    `&cbid=${encodeURIComponent(cbid)}`

  const res = await fetch(url)
  const data = await res.json()

  if (!res.ok || data?.error) {
    throw new Error(data?.error ?? 'Failed to fetch vibration hourly')
  }

  return data
}

