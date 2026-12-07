import { useMemo } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts'

import type {
  ButtonSummaryRow2,
  ButtonSummaryResponse
} from '@/features/ButtonSummary/types/ButtonSummary'

type Props = {
  rows: ButtonSummaryRow2[] | ButtonSummaryResponse
  outputData?: any
  mode: 'highest' | 'lowest'
  onSelectMachine?: (machine: string) => void
}

// Transform new API response to ButtonSummaryRow2 format
const transformApiResponseToRows = (
  response: ButtonSummaryResponse,
  outputData?: any
): ButtonSummaryRow2[] => {
  const rows: ButtonSummaryRow2[] = []

  // If main API data is empty, use output API data directly
  if (!response.data || response.data.length === 0) {
    if (outputData?.data) {
      outputData.data.forEach((machine: any) => {
        machine.shifts.forEach((shift: any) => {
          rows.push({
            Col_Line: machine.assembly_line || '',
            DEVICE_ID: parseInt(machine.device_id),
            Machine_Name: machine.machine_name,
            STYLE: machine.style || '',
            PART: undefined,
            SHIFT_NAME: shift.shift_name,
            OPERATOR_NIK: shift.operator_nik || '',
            OPERATOR_NAME: shift.operator_name || '',
            QtyManual: shift.qty_manual || 0,
            TOTAL_BUTTON: shift.qty_manual || 0,
            AVG_BUTTON: shift.avg_button || 0,
            TARGET_BUTTON: shift.target_button || 0,
            TARGET_PER_HOUR: shift.target_per_hour || 0,
            ACHIEVEMENT: shift.achievement || 0,
            WORK_STATUS: machine.work_status || 'NO_DATA'
          })
        })
      })
    }
    return rows
  }

  // Check if main API has data (total_rows > 0)
  const hasMainApiData = response.total_rows && response.total_rows > 0

  // If main API has no data, use second API data entirely
  if (!hasMainApiData && outputData?.data) {
    outputData.data.forEach((machine: any) => {
      machine.shifts.forEach((shift: any) => {
        rows.push({
          Col_Line: machine.assembly_line || '',
          DEVICE_ID: parseInt(machine.device_id),
          Machine_Name: machine.machine_name,
          STYLE: machine.style || '',
          PART: undefined,
          SIZE: undefined,
          PO_NO: undefined,
          SHIFT_NAME: shift.shift_name,
          OPERATOR_NIK: shift.operator_nik || '',
          OPERATOR_NAME: shift.operator_name || '',
          QtyManual: shift.qty_manual || 0,
          TOTAL_BUTTON: shift.qty_manual || 0,
          AVG_BUTTON: shift.avg_button || 0,
          TARGET_BUTTON: shift.target_button || 0,
          TARGET_PER_HOUR: shift.target_per_hour || 0,
          TARGET_BUTTON_SCHEDULE: undefined,
          TARGET_PER_HOUR_SCHEDULE: undefined,
          ACHIEVEMENT: shift.achievement || 0,
          WORK_STATUS: machine.work_status || 'NO_DATA',
          TARGET_BUTTON_ORIGINAL: undefined,
          TARGET_PER_HOUR_ORIGINAL: undefined,
          ACHIEVEMENT_ORIGINAL: undefined
        })
      })
    })
    return rows
  }

  // Create a map for quick lookup of output data by machine and shift
  const outputMap = new Map<string, any>()
  if (outputData?.data) {
    outputData.data.forEach((machine: any) => {
      machine.shifts.forEach((shift: any) => {
        const key = `${machine.machine_name}_${shift.shift_name}`
        outputMap.set(key, {
          total_button: shift.total_button,
          avg_button: shift.avg_button,
          qty_manual: shift.qty_manual
        })
      })
    })
  }

  response.data.forEach(machine => {
    machine.shifts.forEach(shift => {
      shift.records.forEach(record => {
        const shiftName = record.work_shift === 'DAY' ? 'DAY' : 'NIGHT'
        const key = `${record.line_machine_name}_${shiftName}`
        const outputInfo = outputMap.get(key)

        rows.push({
          Col_Line: record.line_assembly,
          DEVICE_ID: parseInt(record.line_machine),
          Machine_Name: record.line_machine_name,
          STYLE: record.style_no,
          PART: record.part,
          SIZE: record.size,
          PO_NO: record.po_no,
          SHIFT_NAME: shiftName,
          OPERATOR_NIK: record.raw_data?.EMPL_NMBR || record.operator_id,
          OPERATOR_NAME: record.raw_data?.OPR_NAME || record.operator_name,
          QtyManual: record.output_qty || outputInfo?.qty_manual || 0,
          TOTAL_BUTTON: record.output_qty || outputInfo?.qty_manual || 0,
          AVG_BUTTON: outputInfo?.avg_button ?? (shift.total_output > 0 ? shift.total_output / shift.records.length : 0),
          TARGET_BUTTON: record.daily_target,
          TARGET_PER_HOUR: record.hourly_target,
          TARGET_BUTTON_SCHEDULE: record.daily_target_schedule,
          TARGET_PER_HOUR_SCHEDULE: record.hourly_target_schedule,
          ACHIEVEMENT: record.productivity,
          WORK_STATUS: record.raw_data?.Status || 'NO_DATA',
          TARGET_BUTTON_ORIGINAL: record.daily_target_original,
          TARGET_PER_HOUR_ORIGINAL: record.hourly_target_original,
          ACHIEVEMENT_ORIGINAL: record.productivity_original
        })
      })
    })
  })

  return rows
}

const ButtonAchChart = ({ rows, outputData, mode, onSelectMachine }: Props) => {

  const chartData = useMemo(() => {

    const machinePartMap: Record<string, { values: number[], poNos: Set<string> }> = {}

    // Transform API response to rows if needed
    const transformedRows = Array.isArray(rows) ? rows : transformApiResponseToRows(rows, outputData)

    const validRows = transformedRows.filter((r: any) => r.ACHIEVEMENT > 0)

    validRows.forEach((r: any) => {

      const part = r.PART || r.part || 'Unknown'
      const poNo = r.PO_NO || r.po_no || '-'
      const key = `${r.Machine_Name}::${part}`

      if (!machinePartMap[key]) {
        machinePartMap[key] = {
          values: [],
          poNos: new Set()
        }
      }

      machinePartMap[key].values.push(r.ACHIEVEMENT)
      machinePartMap[key].poNos.add(poNo)

    })

    const avgPerMachinePart = Object.entries(machinePartMap).map(([key, data]) => {
      const [machine, part] = key.split('::')
      const poNos = Array.from(data.poNos).join(', ')
      return {
        machine,
        part,
        poNos,
        ach: Math.min(
          data.values.reduce((a, b) => a + b, 0) / data.values.length,
          200
        )
      }
    })

    const sorted = avgPerMachinePart.sort((a, b) =>
      mode === 'highest'
        ? b.ach - a.ach
        : a.ach - b.ach
    )

    return sorted.slice(0, 10)

  }, [rows, outputData, mode])

  const title =
    mode === 'highest'
      ? 'Top 10 Highest Productivity'
      : 'Top 10 Lowest Productivity'

  return (

    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">

      <h2 className="text-sm font-semibold text-slate-100 mb-1">
        {title}
      </h2>

      <p className="text-xs text-slate-400 mb-4">
        Average achievement per machine &amp; panel
      </p>

      <div className="h-64 min-h-[260px] w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950/40 px-2 py-2">

        <ResponsiveContainer width="100%" height="100%">

          <BarChart
            data={chartData}
            margin={{ top: 20, right: 20, left: -20, bottom: 50 }}
          >

            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />

            <XAxis
              dataKey="machine"
              tick={{ fill: '#9ca3af', fontSize: 10 }}
              axisLine={{ stroke: '#4b5563' }}
              tickLine={{ stroke: '#4b5563' }}
              angle={-45}
              textAnchor="end"
              height={70}
              tickFormatter={(_value, index) => {
                const item = chartData[index]
                return `${item?.machine}\n${item?.part?.substring(0, 15)}...`
              }}
            />

            <YAxis
              domain={[0, 200]}   // batas 0% - 200%
              tick={{ fill: '#9ca3af', fontSize: 11 }}
              axisLine={{ stroke: '#4b5563' }}
              tickLine={{ stroke: '#4b5563' }}
              tickFormatter={(value) =>
                typeof value === 'number'
                  ? `${value.toFixed(0)}%`
                  : ''
              }
            />

            <Tooltip
              contentStyle={{
                backgroundColor: '#020617',
                border: '1px solid #1f2937',
                borderRadius: 8,
                fontSize: 12,
              }}
              labelStyle={{ color: '#e5e7eb' }}
              itemStyle={{ color: '#38bdf8' }}
              formatter={(value: any) => typeof value === 'number' ? `${value.toFixed(1)}%` : ''}
              labelFormatter={(label, payload: any) => {
                const item = payload?.[0]?.payload
                if (!item) return label
                return `${item.machine} - ${item.part}\nPO: ${item.poNos}`
              }}
            />

              <Bar
                dataKey="ach"
                fill={mode === 'highest' ? '#38bdf8' : '#f87171'}
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
                minPointSize={6}
                cursor="pointer"
                onClick={(data: any) => {
                  const machine = data?.payload?.machine
                  if (machine) onSelectMachine?.(machine)
                }}
              >
              <LabelList
                dataKey="ach"
                position="top"
                formatter={(value) =>
                  typeof value === 'number'
                    ? `${value.toFixed(1)}%`
                    : ''
                }
              />

            </Bar>

          </BarChart>

        </ResponsiveContainer>

      </div>

    </div>

  )
}

export default ButtonAchChart