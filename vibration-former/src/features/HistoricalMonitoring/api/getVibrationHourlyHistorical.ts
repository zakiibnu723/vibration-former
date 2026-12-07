import { BASE_API_URL2 } from '@/config/api'

export async function getVibrationHourlyHistory(
  officeCode: string,
  startDate: string,
  endDate: string,
  cbid: string
) {
  const url =
    `${BASE_API_URL2}/GetVibrationHourly` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&startDate=${encodeURIComponent(startDate)}` +
    `&endDate=${encodeURIComponent(endDate)}` +
    `&cbid=${encodeURIComponent(cbid)}`

  const res = await fetch(url)
  const data = await res.json()

  if (!res.ok || data?.error) {
    throw new Error(data?.error ?? 'Failed to fetch vibration hourly history')
  }

  return data
}
