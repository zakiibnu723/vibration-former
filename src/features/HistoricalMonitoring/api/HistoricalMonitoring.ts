import { BASE_API_URL2 } from '@/config/api'

export interface GetHistoricalSummaryParams {
  officeCode: string
  startDate: string
  endDate: string
  factory: string
  factory2: string
}

export async function getHistoricalSummary({
  officeCode,
  startDate,
  endDate,
  factory,
  factory2,
}: GetHistoricalSummaryParams) {
  const url =
    `${BASE_API_URL2}/GetVibOutputHistory` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&startDate=${encodeURIComponent(startDate)}` +
    `&endDate=${encodeURIComponent(endDate)}` +
    `&factory=${encodeURIComponent(factory)}` +
    `&factory2=${encodeURIComponent(factory2)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch historical monitoring')
  }

  const data = await res.json()

  // backend kadang balikin { error: "..." }
  if (data?.error) {
    throw new Error(data.error)
  }

  return data
}
