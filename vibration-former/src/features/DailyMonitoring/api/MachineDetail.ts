import { BASE_API_URL2 } from "@/config/api"

export const getMachineDetailInfo = async (
  office: string,
  workDate: string,
  machineName: string
) => {

  const params = new URLSearchParams({
    OfficeCode: office,
    workDate: workDate,
    machineName: machineName
  })

  const url = `${BASE_API_URL2}/GetCBCFormerDetail?${params.toString()}`

  const res = await fetch(url)

  if (!res.ok) throw new Error("Failed fetch machine detail")

  const data = await res.json()

  return data
}