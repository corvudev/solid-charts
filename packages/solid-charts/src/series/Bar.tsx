import type { ComponentProps } from '@solidjs/web'
import { useChartContext } from '@src/components/context'
import createBands from '@src/lib/createBands'
import createBaseLine from '@src/lib/createBaseLine'
import createPoints from '@src/lib/createPoints'
import createSeries from '@src/lib/createSeries'
import { withDefaults } from '@src/lib/props'
import type { OverrideProps } from '@src/lib/types'
import { accessData, sameItems } from '@src/lib/utils'
import { For, createEffect, createMemo, createUniqueId, omit } from 'solid-js'

export type BarProps = OverrideProps<
  Omit<ComponentProps<'rect'>, 'x' | 'width' | 'y' | 'height'>,
  {
    /**
     * The key in the data object used to render the bar series. Don't provide a key if the data is a simple array of numbers.
     */
    dataKey?: string
    /**
     * The id of the y axis to use for the bar series.
     * @defaultValue '0'
     */
    axisId?: string
    /**
     * The id of the stack to use for the bar series.
     */
    stackId?: string
  }
>

/** Bar series component.
 *
 * @data `data-sc-bar-group` - Present on every bar group element.
 * @data `data-sc-bar` - Present on every bar rect element.
 */
const Bar = (props: BarProps) => {
  const seriesId = createUniqueId()

  const defaultedProps = withDefaults(
    {
      axisId: '0',
      fill: 'currentColor',
      stroke: 'none',
    },
    props,
  )

  const otherProps = omit(defaultedProps, 'dataKey', 'axisId', 'stackId')

  const chartContext = useChartContext()

  // Effects don't compare, the memo keeps the bar from registering again
  const barKey = createMemo(() => defaultedProps.stackId ?? seriesId)
  createEffect(barKey, (key) => {
    chartContext.registerBar(key)
    return () => chartContext.unregisterBar(key)
  })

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

  const baseLine = createBaseLine({
    dataKey: () => defaultedProps.dataKey,
    axisId: () => defaultedProps.axisId,
    stackId: () => defaultedProps.stackId,
    data,
    chartContext,
  })

  const bands = createBands({
    seriesId,
    stackId: () => defaultedProps.stackId,
    data,
    chartContext,
  })

  const bars = () => {
    const _points = points()
    let _baseLine = baseLine()
    if (!Array.isArray(_baseLine)) {
      _baseLine = new Array(_points.length).fill(_baseLine)
    }
    const _bands = bands()
    return new Array(_points.length).fill(null).map((_, i) => {
      const y = _points[i]![1]
      const baseLine = _baseLine[i]!
      return {
        x: _bands[i]!.x,
        width: _bands[i]!.width,
        y: y > baseLine ? baseLine : y,
        height: y > baseLine ? y - baseLine : baseLine - y,
      }
    })
  }

  return (
    <g data-sc-bar-group="">
      <For each={bars()} keyed={false}>
        {(bar) => <rect {...bar()} {...otherProps} data-sc-bar="" />}
      </For>
    </g>
  )
}

export default Bar
