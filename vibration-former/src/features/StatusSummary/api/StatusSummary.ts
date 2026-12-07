import { BASE_API_URL2 } from '@/config/api'

export async function getCBStatusRealtime(officeCode: string) {
  const url =
    `${BASE_API_URL2}/GetCBCVibFormerStatus` +
    `?OfficeCode=${encodeURIComponent(officeCode)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch CB Status Realtime')
  }

  return res.json()
}