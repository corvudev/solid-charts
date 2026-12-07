import { type Accessor, createContext, useContext } from 'solid-js'

// Components register accessors instead of values, so that everything derived
// from them updates in the same flush as the data.
export type Inset = {
  top: Map<string, Accessor<number>>
  right: Map<string, Accessor<number>>
  bottom: Map<string, Accessor<number>>
  left: Map<string, Accessor<number>>
}

export type Domain = { min: number; max: number }

export type AxisRange = [number | 'min', number | 'max']

/** Values by series id, by data key. Series with the same data key share a layer. */
export type Stack = Map<string, Map<string, Accessor<number[]>>>

export type BarConfig = {
  bandGap: number | `${number}%`
  barGap: number | `${number}%`
  barSize?: number | `${number}%`
  maxBarSize?: number | `${number}%`
}

export type ChartContextType = {
  data: Accessor<any[]>
  width: Accessor<number>
  height: Accessor<number>
  getInset: (
    edge: 'top' | 'right' | 'bottom' | 'left',
    exclude?: string,
  ) => number
  registerInset: (
    edge: 'top' | 'right' | 'bottom' | 'left',
    key: string,
    size: Accessor<number>,
  ) => void
  unregisterInset: (
    edge: 'top' | 'right' | 'bottom' | 'left',
    key: string,
  ) => void
  pointerPosition: Accessor<{ x: number; y: number } | null>
  pointerInChart: Accessor<boolean>
  wrapperRef: Accessor<HTMLDivElement | null>
  /** The stacked values by data key, from bottom to top. */
  getStack: (stackId: string | undefined) => Map<string, number[]> | undefined
  registerStack: (
    stackId: string,
    dataKey: string,
    seriesId: string,
    values: Accessor<number[]>,
  ) => void
  unregisterStack: (stackId: string, dataKey: string, seriesId: string) => void
  registerAxis: (
    axisId: string,
    data:
      | { type: 'series'; seriesId: string; domain: Accessor<Domain> }
      | { type: 'user'; range: Accessor<AxisRange | null> },
  ) => void
  unregisterAxis: (
    axisId: string,
    data:
      | {
          type: 'series'
          seriesId: string
        }
      | {
          type: 'user'
        },
  ) => void
  getAxis: (axisId: string) => {
    min: number
    max: number
    userDefined: boolean
  }
  barConfig: Accessor<BarConfig>
  bars: Accessor<Set<string>>
  registerBar: (key: string) => void
  unregisterBar: (key: string) => void
  toSvgPosition: (position: number, dimension: 'width' | 'height') => number
  toContainerPosition: (
    position: number,
    dimension: 'width' | 'height',
  ) => number
}

export const ChartContext = createContext<ChartContextType | null>(null)

export const useChartContext = () => {
  const context = useContext(ChartContext)
  if (!context) {
    throw new Error(
      '[solid-charts]: Chart context not found. Make sure to wrap chart components in <Chart>',
    )
  }
  return context
}
