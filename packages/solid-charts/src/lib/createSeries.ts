import type { ChartContextType } from '@src/components/context'
import { type Accessor, createEffect } from 'solid-js'

const createSeries = (props: {
  seriesId: string
  dataKey: Accessor<string | undefined>
  axisId: Accessor<string>
  stackId: Accessor<string | undefined>
  data: Accessor<number[]>
  chartContext: ChartContextType
}) => {
  createEffect(
    () => ({
      stackId: props.stackId(),
      dataKey: props.dataKey() ?? '',
      data: props.data(),
    }),
    ({ stackId, dataKey, data }) => {
      if (!stackId) return
      const { seriesId, chartContext } = props
      chartContext.registerStack(stackId, dataKey, seriesId, data)
      return () => chartContext.unregisterStack(stackId, dataKey, seriesId)
    },
  )

  const domain = () => {
    const stackId = props.stackId()
    const stack =
      stackId !== undefined && props.chartContext.stacks().get(stackId)

    const data = props.data()

    const stackValues = stack
      ? [...stack.values()].flatMap((stack) => stack.values)
      : []
    const min = Math.min(...data, ...stackValues)

    let max: number | null = null
    if (stack) {
      const stackDataKeys = [...stack.keys()]

      for (let dataIdx = 0; dataIdx < data.length; dataIdx++) {
        let stackedValue = 0

        for (const stackDataKey of stackDataKeys) {
          stackedValue += stack.get(stackDataKey)?.values[dataIdx] ?? 0
        }

        max = Math.max(max ?? stackedValue, stackedValue)
      }
    }
    max = max ?? Math.max(...data)

    return { min, max }
  }

  createEffect(
    () => ({ axisId: props.axisId(), ...domain() }),
    ({ axisId, min, max }) => {
      const { seriesId, chartContext } = props
      chartContext.registerAxis(axisId, { type: 'series', seriesId, min, max })
      return () =>
        chartContext.unregisterAxis(axisId, { type: 'series', seriesId })
    },
  )
}

export default createSeries
