import { type Accessor, createEffect, createSignal } from 'solid-js'

const createSize = (props: {
  element: Accessor<HTMLElement | null>
}): Accessor<[number, number] | null> => {
  const [size, setSize] = createSignal<[number, number] | null>(null, {
    equals: (a, b) => a?.[0] === b?.[0] && a?.[1] === b?.[1],
  })

  createEffect(
    () => props.element(),
    (element) => {
      if (!element) return

      const syncSize = () => {
        setSize([element.clientWidth, element.clientHeight])
      }
      syncSize()

      const observer = new ResizeObserver(syncSize)
      observer.observe(element)
      return () => observer.disconnect()
    },
  )

  return size
}

export default createSize
