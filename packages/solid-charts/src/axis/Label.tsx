import type { ComponentProps } from '@solidjs/web'
import { useAxisContext } from '@src/axis/context'
import { useChartContext } from '@src/components/context'
import createLabelTicks from '@src/lib/createLabelTicks'
import { getAverageCharSize } from '@src/lib/dom/charSize'
import createSvgSize from '@src/lib/dom/createSvgSize'
import { withDefaults } from '@src/lib/props'
import type { OverrideProps } from '@src/lib/types'
import {
  For,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
} from 'solid-js'

export type LabelProps = OverrideProps<
  Omit<ComponentProps<'text'>, 'x' | 'y'>,
  {
    /**
     * Optional function to format the label text.
     * @defaultValue (value) => String(value)
     */
    format?: (value: any) => string
    /**
     * The interval at which to show labels.
     * @defaultValue 'preserveEnd'
     */
    interval?: 'preserveStart' | 'preserveEnd' | 'preserveStartEnd' | number
    /**
     * The minimum gap between labels.
     * @defaultValue 16px
     */
    labelGap?: number
  }
>

/** Axis label component.
 *
 * @data `data-sc-axis-label-group` - Present on every label group element.
 * @data `data-sc-axis-label` - Present on every label text element.
 */
const Label = (props: LabelProps) => {
  const chartContext = useChartContext()
  const axisContext = useAxisContext()

  const defaultedProps = withDefaults(
    {
      format: (value: any) => String(value),
      interval: 'preserveEnd' as const,
      labelGap: 16,
      fill: 'currentColor',
      get 'text-anchor'() {
        return axisContext.position() === 'left'
          ? ('end' as const)
          : axisContext.position() === 'right'
            ? ('start' as const)
            : ('middle' as const)
      },
      get 'dominant-baseline'() {
        return axisContext.axis() === 'y' ? ('central' as const) : undefined
      },
      get dx() {
        return axisContext.position() === 'left'
          ? '-0.5em'
          : axisContext.position() === 'right'
            ? '0.5em'
            : undefined
      },
      get dy() {
        return axisContext.position() === 'bottom'
          ? '0.3em'
          : axisContext.position() === 'bottom'
            ? '-0.3em'
            : undefined
      },
    },
    props,
  )
  const otherProps = omit(defaultedProps, 'format', 'interval', 'labelGap')

  const [labelGroupRef, setLabelGroupRef] = createSignal<SVGGElement | null>(
    null,
  )

  const labelGroupSize = createSvgSize({
    element: labelGroupRef,
    dimension: () => (axisContext.axis() === 'x' ? 'height' : 'width'),
  })
  const position = createMemo(() => axisContext.position())
  createEffect(position, (position) => {
    chartContext.registerInset(
      position,
      'axis.label',
      () => labelGroupSize() ?? 0,
    )
    return () => chartContext.unregisterInset(position, 'axis.label')
  })

  const labelAxisId = createUniqueId()

  const [averageCharSize, setAverageCharSize] = createSignal({
    x: 0,
    y: 0,
  })
  createEffect(
    () => ({ labelGroup: labelGroupRef(), textProps: { ...otherProps } }),
    ({ labelGroup, textProps }) => {
      if (!labelGroup) return
      setAverageCharSize(getAverageCharSize(labelGroup, textProps, labelAxisId))
    },
  )

  createLabelTicks({
    ticks: axisContext.ticks,
    interval: () => defaultedProps.interval,
    labelGap: () => defaultedProps.labelGap,
    format: () => defaultedProps.format,
    averageCharSize,
    chartContext,
    axisContext,
  })

  const x = (tick: any) => {
    switch (axisContext.position()) {
      case 'top':
      case 'bottom': {
        const tickPosition = axisContext.scale().scale(tick)
        const size = averageCharSize().x * defaultedProps.format(tick).length
        const start = tickPosition - size / 2
        const end = tickPosition + size / 2

        if (start < 0) {
          return tickPosition - start
        }
        if (end > chartContext.width()) {
          return tickPosition - (end - chartContext.width())
        }
        return tickPosition
      }
      case 'left':
        return chartContext.getInset('left')
      case 'right':
        return chartContext.width() - chartContext.getInset('right')
    }
  }

  const y = (tick: any) => {
    switch (axisContext.position()) {
      case 'top':
        return chartContext.getInset('top', 'axis.label')
      case 'bottom':
        return (
          chartContext.height() - chartContext.getInset('bottom', 'axis.label')
        )
      case 'left':
      case 'right':
        return axisContext.scale().scale(tick)
    }
  }

  return (
    <g ref={setLabelGroupRef} data-sc-axis-label-group="">
      <For each={axisContext.labelTicks()}>
        {(tick) => (
          <text x={x(tick)} y={y(tick)} data-sc-axis-label="" {...otherProps}>
            {defaultedProps.format(tick)}
          </text>
        )}
      </For>
    </g>
  )
}

export default Label
