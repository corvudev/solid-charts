import type { ComponentProps, JSX } from '@solidjs/web'
import {
  type AxisRange,
  type BarConfig,
  ChartContext,
  type Domain,
  type Inset,
  type Stack,
} from '@src/components/context'
import createSize from '@src/lib/dom/createSize'
import { combineStyle, withDefaults } from '@src/lib/props'
import type { OverrideProps } from '@src/lib/types'
import { type Accessor, createMemo, createSignal, omit } from 'solid-js'

const DEFAULT_INSET = 8

export type ChartProps = OverrideProps<
  Omit<ComponentProps<'svg'>, 'viewBox'>,
  {
    /**
     * The data array to be used in the chart. Can either be a simple array of numbers or an array of objects.
     */
    data: number[] | object[]
    /**
     * The `viewBox` width of the chart. Can be a number or 'responsive'.
     * @defaultValue `'responsive'`
     */
    width?: 'responsive' | number
    /**
     * The `viewBox` height of the chart. Can be a number or 'responsive'.
     * @defaultValue `'responsive'`
     */
    height?: 'responsive' | number
    /**
     * The inset padding of the chart. Used to accommodate for line series with curve interpolation that might overflow the chart area.
     * @defaultValue `8`
     */
    inset?:
      | number
      | {
          top?: number
          right?: number
          bottom?: number
          left?: number
        }
    /**
     * The global configuration for bar series.
     * @defaultValue `{ bandGap: '10%', barGap: '10%' }`
     */
    barConfig?: Partial<BarConfig>
    /** @hidden */
    children?: JSX.Element
  }
>

/**
 * svg element and context provider for the chart.
 *
 * @data `data-sc-chart` - Present on every chart svg element.
 * @data `data-sc-wrapper` - Present on every chart wrapper element.
 */
const Chart = (props: ChartProps) => {
  const defaultedProps = withDefaults(
    {
      width: 'responsive' as const,
      height: 'responsive' as const,
      inset: DEFAULT_INSET,
      barConfig: {
        bandGap: '10%',
        barGap: '10%',
      },
    },
    props,
  )

  const otherProps = omit(
    defaultedProps,
    'data',
    'width',
    'height',
    'inset',
    'barConfig',
    'ref',
    'style',
    'children',
  )

  // Space reserved by chart components, on top of the `inset` prop
  const [reservedInset, setReservedInset] = createSignal<Inset>({
    top: new Map(),
    right: new Map(),
    bottom: new Map(),
    left: new Map(),
  })

  const [stacks, setStacks] = createSignal(new Map<string, Stack>())

  const [axes, setAxes] = createSignal(
    new Map<
      string,
      {
        series: Map<string, Accessor<Domain>>
        userRange: Accessor<AxisRange | null> | null
      }
    >(),
  )

  const [bars, setBars] = createSignal(new Set<string>())

  const [pointerPosition, setPointerPosition] = createSignal<{
    x: number
    y: number
  } | null>(null)

  const [svgRef, setSvgRef] = createSignal<SVGElement | null>(null)
  const [wrapperRef, setWrapperRef] = createSignal<HTMLDivElement | null>(null)

  const containerSize = createSize({
    element: () => {
      const svg = svgRef()
      return svg ? svg.parentElement : null
    },
  })

  const resolveSize = (
    size: 'responsive' | number,
    dimension: 'width' | 'height',
  ) => {
    if (size === 'responsive') {
      const _containerSize = containerSize()
      if (!_containerSize) return 0
      return dimension === 'width' ? _containerSize[0] : _containerSize[1]
    }
    return size as number
  }

  const svgSize = createMemo(() => {
    return [
      resolveSize(defaultedProps.width, 'width'),
      resolveSize(defaultedProps.height, 'height'),
    ] as [number, number]
  })

  const getInset = (
    edge: 'top' | 'right' | 'bottom' | 'left',
    exclude?: string,
  ) => {
    const inset = defaultedProps.inset
    const baseInset =
      typeof inset === 'number' ? inset : (inset[edge] ?? DEFAULT_INSET)

    return reservedInset()
      [edge].entries()
      .reduce((acc, [key, size]) => {
        if (key === exclude) return acc
        return acc + size()
      }, baseInset)
  }

  const pointerInChart = createMemo(() => {
    const _pointerPosition = pointerPosition()
    if (!_pointerPosition) return false

    const left = getInset('left')
    const right = svgSize()[0] - getInset('right')

    const top = getInset('top')
    const bottom = svgSize()[1] - getInset('bottom')

    const x = toSvgPosition(_pointerPosition.x, 'width')
    const y = toSvgPosition(_pointerPosition.y, 'height')

    return x >= left && x <= right && y >= top && y <= bottom
  })

  const toSvgPosition = (position: number, dimension: 'width' | 'height') => {
    const _containerSize = containerSize()?.[dimension === 'width' ? 0 : 1]
    if (!_containerSize) return 0
    const _svgSize = svgSize()![dimension === 'width' ? 0 : 1]
    return (position / _containerSize) * _svgSize
  }

  const toContainerPosition = (
    position: number,
    dimension: 'width' | 'height',
  ) => {
    const _containerSize = containerSize()?.[dimension === 'width' ? 0 : 1]
    if (!_containerSize) return 0
    const _svgSize = svgSize()![dimension === 'width' ? 0 : 1]
    return (position / _svgSize) * _containerSize
  }

  return (
    <ChartContext
      value={{
        data: () => defaultedProps.data,
        width: () => svgSize()[0],
        height: () => svgSize()[1],
        getInset,
        registerInset: (edge, key, size) => {
          setReservedInset((prev) => ({
            ...prev,
            [edge]: new Map(prev[edge]).set(key, size),
          }))
        },
        unregisterInset: (edge, key) => {
          setReservedInset((prev) => {
            const next = new Map(prev[edge])
            next.delete(key)
            return { ...prev, [edge]: next }
          })
        },
        pointerPosition,
        pointerInChart,
        wrapperRef,
        getStack: (stackId) => {
          const stack = stackId !== undefined && stacks().get(stackId)
          if (!stack) return
          return new Map(
            [...stack].map(([dataKey, series]) => {
              const [values] = series.values()
              return [dataKey, values!()]
            }),
          )
        },
        registerStack: (stackId, dataKey, seriesId, values) => {
          setStacks((prev) => {
            const stack = new Map(prev.get(stackId))
            const series = new Map(stack.get(dataKey))
            stack.set(dataKey, series.set(seriesId, values))
            return new Map(prev).set(stackId, stack)
          })
        },
        unregisterStack: (stackId, dataKey, seriesId) => {
          setStacks((prev) => {
            const stack = new Map(prev.get(stackId))
            const series = new Map(stack.get(dataKey))
            series.delete(seriesId)
            if (series.size === 0) {
              stack.delete(dataKey)
            } else {
              stack.set(dataKey, series)
            }
            const next = new Map(prev)
            if (stack.size === 0) {
              next.delete(stackId)
            } else {
              next.set(stackId, stack)
            }
            return next
          })
        },
        registerAxis: (axisId, data) => {
          setAxes((prev) => {
            const axis = prev.get(axisId)
            const series = new Map(axis?.series)
            let userRange = axis?.userRange ?? null

            if (data.type === 'series') {
              series.set(data.seriesId, data.domain)
            } else {
              userRange = data.range
            }
            return new Map(prev).set(axisId, { series, userRange })
          })
        },
        unregisterAxis: (axisId, data) => {
          setAxes((prev) => {
            const axis = prev.get(axisId)
            if (!axis) return prev
            const series = new Map(axis.series)
            let userRange = axis.userRange

            if (data.type === 'series') {
              series.delete(data.seriesId)
            } else {
              userRange = null
            }
            const next = new Map(prev)
            if (series.size === 0 && userRange === null) {
              next.delete(axisId)
            } else {
              next.set(axisId, { series, userRange })
            }
            return next
          })
        },
        getAxis: (axisId) => {
          const axis = axes().get(axisId)
          // Fallback while rendering. Maybe there is a better solution for this?
          if (!axis) {
            return {
              min: 0,
              max: 0,
              userDefined: false,
            }
          }
          const series = axis.series.values().reduce(
            (acc, domain) => {
              const { min, max } = domain()
              return {
                min: Math.min(acc.min, min),
                max: Math.max(acc.max, max),
              }
            },
            { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY },
          )
          const userRange = axis.userRange?.()
          const userMin = userRange?.[0]
          const userMax = userRange?.[1]
          return {
            min: typeof userMin === 'number' ? userMin : series.min,
            max: typeof userMax === 'number' ? userMax : series.max,
            userDefined: !!userRange,
          }
        },
        barConfig: () => defaultedProps.barConfig as BarConfig,
        bars,
        registerBar: (key) => {
          setBars((prev) => new Set(prev).add(key))
        },
        unregisterBar: (key) => {
          setBars((prev) => {
            const next = new Set(prev)
            next.delete(key)
            return next
          })
        },
        toSvgPosition,
        toContainerPosition,
      }}
    >
      <div
        ref={setWrapperRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
        }}
        data-sc-wrapper=""
      >
        <svg
          ref={[setSvgRef, props.ref]}
          style={combineStyle(
            {
              width: '100%',
              height: '100%',
            },
            defaultedProps.style,
          )}
          viewBox={`0 0 ${svgSize()[0]} ${svgSize()[1]}`}
          onMouseMove={(event) => {
            setPointerPosition({
              x:
                event.clientX -
                event.currentTarget.getBoundingClientRect().left,
              y:
                event.clientY - event.currentTarget.getBoundingClientRect().top,
            })
          }}
          onMouseLeave={() => {
            setPointerPosition(null)
          }}
          data-sc-chart=""
          {...(otherProps as ComponentProps<'svg'>)}
        >
          {props.children}
        </svg>
      </div>
    </ChartContext>
  )
}

export default Chart
