import { BASE_API_URL2 } from '@/config/api'

export async function getQCCompare(
  officeCode: string,
  workDate: string
) {
  const url =
    `${BASE_API_URL2}/GetCBCFormerCompareQC` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&workDate=${encodeURIComponent(workDate)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch QC compare data')
  }

  return res.json()
}

export async function getQCCompareDetail(
  factoryA: string,
  factoryB: string,
  workDate: string,
  assemblyLine: string,
  style: string
) {
  const url =
    `${BASE_API_URL2}/GetQCCompareDetail` +
    `?FactoryA=${encodeURIComponent(factoryA)}` +
    `&FactoryB=${encodeURIComponent(factoryB)}` +
    `&WorkDate=${encodeURIComponent(workDate)}` +
    `&AssemblyLine=${encodeURIComponent(assemblyLine)}` +
    `&Style=${encodeURIComponent(style)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch QC compare detail data')
  }

  return res.json()
}