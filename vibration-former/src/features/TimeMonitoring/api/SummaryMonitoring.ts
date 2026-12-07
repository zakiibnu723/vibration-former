import { BASE_API_URL2 } from '@/config/api'

export async function getSummaryMonitoring(
  officeCode: string,
  workDate: string
) {
  const url =
    `${BASE_API_URL2}/GetCBCSummaryCheckTimeSMV` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&startDate=${encodeURIComponent(workDate)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch summary monitoring')
  }

  return res.json()
}

export async function saveSummaryRemark(
  officeCode: string,
  CBID: string,
  workDate: string,
  remark: string,
  user: string
) {
  const url = `${BASE_API_URL2}/SaveCBCFormerTimeSMVRemark`

  const body = new URLSearchParams({
    OfficeCode: officeCode,
    CBID: CBID,
    WorkDate: workDate,
    Remark: remark,
    User: user,
  })

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  if (!res.ok) {
    throw new Error('Failed to save remark')
  }

  return res.json()
}

