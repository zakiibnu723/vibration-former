import { BASE_API_URL2 } from '@/config/api'
import type { ButtonSummaryResponse } from '../types/ButtonSummary'

export async function getButtonSummaryDetail(
  officeCode: string,
  workDate: string
) {
  const url =
    `${BASE_API_URL2}/GetCBCVibFormerButton` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&workDate=${encodeURIComponent(workDate)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch detail')
  }

  return res.json()
}

export async function getButtonSummary(
  factory: string,
  workDate: string,
  machine?: string
): Promise<ButtonSummaryResponse> {
  const url =
    `${BASE_API_URL2}/FO_VIEW_RECORDING_FOR_WEB` +
    `?FACTORY=${encodeURIComponent(factory)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&MACHINE=${encodeURIComponent(machine || '')}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch summary')
  }

  return res.json()
}

export async function getButtonSummaryForOutput(
  officeCode: string,
  workDate: string
) {
  const url =
    `${BASE_API_URL2}/GetCBCVibFormerButtonSummary` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&workDate=${encodeURIComponent(workDate)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch summary for output')
  }

  return res.json()
}

export async function saveButtonRemark(
  officeCode: string,
  deviceId: number,
  workDate: string,
  jam: string,
  remark: string,
  user: string
) {
  const url = `${BASE_API_URL2}/SaveCBCFormerButtonRemark`

  const body = new URLSearchParams({
    OfficeCode: officeCode,
    DeviceId: deviceId.toString(),
    WorkDate: workDate,
    Jam: jam,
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
export async function getButtonTrend(
  officeCode: string,
  mode: string,
  shift: string,
  machineId?: number,
  startDate?: string,
  endDate?: string,
  groupBy: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'DAILY'
) {
  const url =
    `${BASE_API_URL2}/GetCBCVibFormerButtonTrend` +
    `?OfficeCode=${encodeURIComponent(officeCode)}` +
    `&Mode=${encodeURIComponent(mode)}` +
    `&Shift=${encodeURIComponent(shift)}` +
    `&MachineID=${machineId ?? 0}` +
    `&StartDate=${encodeURIComponent(startDate ?? '')}` +
    `&EndDate=${encodeURIComponent(endDate ?? '')}` +
    `&GroupBy=${encodeURIComponent(groupBy)}`

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error('Failed to fetch trend')
  }

  return res.json()
}

export async function getWebMonitoringView(
  factory: string,
  startDate: string,
  endDate: string
): Promise<any[]> {
  const url =
    `${BASE_API_URL2}/FO_WEB_MONITORING_VIEW` +
    `?FACTORY=${encodeURIComponent(factory)}` +
    `&START=${encodeURIComponent(startDate)}` +
    `&END=${encodeURIComponent(endDate)}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error('Network response was not ok');
  }

  const result = await res.json();
  // Menyesuaikan jika ASMX membungkus return value di dalam properti d atau langsung objek data
  return result?.data || result?.d || result || [];
}

interface InsertRecordingParams {
  factory: string;
  workDate: string;
  user: string;
  line: string;
  autoNo: string;
  workShift: string;
}

/**
 * Menyimpan data perekaman manual ke database (Menggunakan GET / QueryString)
 */
export async function insertRecordingManual(
  params: InsertRecordingParams
): Promise<any> {
  const url =
    `${BASE_API_URL2}/FO_WEB_INSERT_RECORDING_MANUAL` +
    `?FACTORY=${encodeURIComponent(params.factory)}` +
    `&WORKDATE=${encodeURIComponent(params.workDate)}` +
    `&USER=${encodeURIComponent(params.user)}` +
    `&LINE=${encodeURIComponent(params.line)}` +
    `&AutoNo=${encodeURIComponent(params.autoNo)}` +
    `&Workshift=${encodeURIComponent(params.workShift)}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error('Failed to insert recording manual');
  }

  return res.json();
}

interface UpdateRecordingParams {
  factory:string;
  id: number;
  column: 'Output_Manual' | 'Col_ActualWorking';
  value: number;
  ket: string
  userUpdate: string;
}

export async function updateRecordingManual(params: UpdateRecordingParams): Promise<any> {
  const url =
    `${BASE_API_URL2}/FO_WEB_UPDATE_RECORDING_MANUAL` +
    `?FACTORY=${params.factory}` +
    `&ID=${params.id}` +
    `&COLUMN=${encodeURIComponent(params.column)}` +
    `&VALUE=${params.value}` +
    `&KET=${encodeURIComponent(params.ket)}`+
    `&USER=${encodeURIComponent(params.userUpdate)}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error('Failed to update recording field');
  }

  return res.json();
}

export async function checkWebAccess(factory: string, user: string): Promise<any> {
  const url = `${BASE_API_URL2}/FO_WEB_ACCESS?FACTORY=${encodeURIComponent(factory)}&USER=${encodeURIComponent(user)}`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export async function deleteRecordingManual(payload: {
  factory: string;
  id: number;
  workDate: string;
}): Promise<{ status: string; message: string }> {
  const url = `${BASE_API_URL2}/FO_WEB_DELETE_RECORDING_MANUAL` +
    `?FACTORY=${encodeURIComponent(payload.factory)}` +
    `&ID=${payload.id}` +
    `&WORKDATE=${encodeURIComponent(payload.workDate)}`;

  const response = await fetch(url, {
    method: 'GET', 
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export async function mapScheduleToDevice(
  factory: string,
  workDate: string,
  user: string,
  autoNo: number,
  idRow: number
): Promise<{ status: string; message: string }> {
  const url =
    `${BASE_API_URL2}/FO_MAPPING_WITH_SCHEDULE` +
    `?FACTORY=${encodeURIComponent(factory)}` +
    `&WORKDATE=${encodeURIComponent(workDate)}` +
    `&USER=${encodeURIComponent(user)}` +
    `&AUTONO=${encodeURIComponent(autoNo)}` +
    `&IDRow=${encodeURIComponent(idRow)}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error('Network response was not ok');
  }

  const result = await res.json();
  return result;
}