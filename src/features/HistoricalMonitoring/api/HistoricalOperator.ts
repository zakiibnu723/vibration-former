import { BASE_API_URL2 } from '@/config/api'

export async function getOperatorHistory(
  officeCode: string,
  machineName: string,
  startDate: string,
  endDate: string
) {
  const url =
    `${BASE_API_URL2}/GetOperatorHistory` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&machineName=${encodeURIComponent(machineName)}` +
    `&startDate=${encodeURIComponent(startDate)}` +
    `&endDate=${encodeURIComponent(endDate)}`

  const res = await fetch(url)
  const data = await res.json()

  if (!res.ok || data?.error) {
    throw new Error(data?.error ?? 'Failed to fetch operator history')
  }

  return data
}