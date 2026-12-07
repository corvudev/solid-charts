import type { ComponentProps } from '@solidjs/web'
import { useChartContext } from '@src/components/context'
import createPoints from '@src/lib/createPoints'
import createSeries from '@src/lib/createSeries'
import { withDefaults } from '@src/lib/props'
import type { OverrideProps } from '@src/lib/types'
import { accessData, sameItems } from '@src/lib/utils'
import Curve from '@src/shapes/Curve'
import type { CurveFactory } from 'd3-shape'
import { createMemo, createUniqueId, omit } from 'solid-js'

export type LineProps = OverrideProps<
  Omit<ComponentProps<'path'>, 'd'>,
  {
    /**
     * The key in the data object used to render the line series. Don't provide a key if the data is a simple array of numbers.
     */
    dataKey?: string
    /**
     * The id of the y axis to use for the line series.
     * @defaultValue '0'
     */
    axisId?: string
    /**
     * The id of the stack to use for the line series.
     */
    stackId?: string
    /**
     * The curve function used to render the line series path.
     */
    curve?: CurveFactory
    /**
     * Whether to connect null values in the line series path.
     */
    connectNulls?: boolean
  }
>

/** Line series component.
 *
 * @data `data-sc-line` - Present on every line path element.
 */
const Line = (props: LineProps) => {
  const seriesId = createUniqueId()

  const defaultedProps = withDefaults(
    {
      axisId: '0',
      stroke: 'currentColor',
      fill: 'none',
    },
    props,
  )

  const otherProps = omit(defaultedProps, 'dataKey', 'axisId', 'stackId')

  const chartContext = useChartContext()

  const data = createMemo(
    () => accessData<number>(chartContext.data(), defaultedProps.dataKey),
    { equals: sameItems },
  )

  createSeries({
    seriesId,
    dataKey: () => defaultedProps.dataKey,
    axisId: () => defaultedProps.axisId,
    stackId: () => defaultedProps.stackId,
    data,
    chartContext,
  })

  const points = createPoints({
    dataKey: () => defaultedProps.dataKey,
    axisId: () => defaultedProps.axisId,
    stackId: () => defaultedProps.stackId,
    data,
    chartContext,
  })

  return <Curve points={points()} data-sc-line="" {...otherProps} />
}

export default Line
