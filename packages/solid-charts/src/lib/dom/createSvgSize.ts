import { type Accessor, createEffect, createSignal } from 'solid-js'

/**
 * Observes the size of an svg element in user units, so it doesn't depend on
 * how far the chart is scaled.
 */
const createSvgSize = (props: {
  element: Accessor<SVGGraphicsElement | null>
  dimension: Accessor<'width' | 'height'>
}): Accessor<number | null> => {
  const [size, setSize] = createSignal<number | null>(null)

  createEffect(
    () => ({ element: props.element(), dimension: props.dimension() }),
    ({ element, dimension }) => {
      if (!element) return

      const syncSize = () => {
        const newSize = element.getBBox()[dimension]
        if (newSize !== 0) setSize(newSize)
      }
      syncSize()

      const observer = new ResizeObserver(syncSize)
      observer.observe(element)
      return () => observer.disconnect()
    },
  )

  return size
}

export default createSvgSize
