import type { ChartContextType } from '@src/components/context'
import { type Accessor, createEffect, createMemo } from 'solid-js'

const createSeries = (props: {
  seriesId: string
  dataKey: Accessor<string | undefined>
  axisId: Accessor<string>
  stackId: Accessor<string | undefined>
  data: Accessor<number[]>
  chartContext: ChartContextType
}) => {
  // Effects don't compare, the memos keep them from registering again
  const axisId = createMemo(() => props.axisId())
  const stackId = createMemo(() => props.stackId())
  const dataKey = createMemo(() => props.dataKey() ?? '')

  createEffect(
    () => ({ stackId: stackId(), dataKey: dataKey() }),
    ({ stackId, dataKey }) => {
      if (!stackId) return
      const { seriesId, chartContext, data } = props
      chartContext.registerStack(stackId, dataKey, seriesId, data)
      return () => chartContext.unregisterStack(stackId, dataKey, seriesId)
    },
  )

  const domain = createMemo(
    () => {
      const stack = props.chartContext.getStack(stackId())
      const data = props.data()

      const stackValues = stack ? [...stack.values()].flat() : []
      const min = Math.min(...data, ...stackValues)

      let max: number | null = null
      if (stack) {
        const stackDataKeys = [...stack.keys()]

        for (let dataIdx = 0; dataIdx < data.length; dataIdx++) {
          let stackedValue = 0

          for (const stackDataKey of stackDataKeys) {
            stackedValue += stack.get(stackDataKey)?.[dataIdx] ?? 0
          }

          max = Math.max(max ?? stackedValue, stackedValue)
        }
      }
      max = max ?? Math.max(...data)

      return { min, max }
    },
    { equals: (a, b) => a.min === b.min && a.max === b.max },
  )

  createEffect(axisId, (axisId) => {
    const { seriesId, chartContext } = props
    chartContext.registerAxis(axisId, { type: 'series', seriesId, domain })
    return () =>
      chartContext.unregisterAxis(axisId, { type: 'series', seriesId })
  })
}

export default createSeries
