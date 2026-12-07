import { type JSX, render } from '@solidjs/web'
import {
  Area,
  Axis,
  AxisCursor,
  AxisGrid,
  AxisLabel,
  AxisTooltip,
  Bar,
  Chart,
  Line,
  Point,
} from '@src/index'
import { Show, createSignal } from 'solid-js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const data = [
  { day: 'Mon', a: 10, b: 40 },
  { day: 'Tue', a: 20, b: 30 },
  { day: 'Wed', a: 30, b: 20 },
]

let container: HTMLDivElement
let dispose: (() => void) | undefined

const mount = (chart: () => JSX.Element) => {
  dispose = render(chart, container)
}

const all = (selector: string) => [...container.querySelectorAll(selector)]
const attr = (selector: string, name: string) =>
  all(selector).map((element) => Number(element.getAttribute(name)))
const labels = () => all('[data-sc-axis-label]').map((el) => el.textContent)

beforeEach(() => {
  // Solid reports reactivity mistakes as console warnings and errors
  vi.spyOn(console, 'warn')
  vi.spyOn(console, 'error')
  container = document.createElement('div')
  container.style.cssText = 'width: 400px; height: 200px; font: 16px monospace'
  document.body.append(container)
})

afterEach(() => {
  dispose?.()
  dispose = undefined
  container.remove()
  expect(console.warn).not.toHaveBeenCalled()
  expect(console.error).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

test('scales points to the chart and follows data, inset and size changes', async () => {
  const [values, setValues] = createSignal([0, 50, 100])
  const [inset, setInset] = createSignal<number | undefined>(undefined)
  mount(() => (
    <Chart data={values()} inset={inset()}>
      <Point />
    </Chart>
  ))

  // An undefined inset falls back to the default of 8
  await expect.poll(() => attr('circle', 'cx')).toEqual([8, 200, 392])
  expect(attr('circle', 'cy')).toEqual([192, 100, 8])

  setValues([200, 0])
  await expect.poll(() => attr('circle', 'cy')).toEqual([8, 192])

  setInset(20)
  await expect.poll(() => attr('circle', 'cx')).toEqual([20, 380])

  container.style.width = '300px'
  await expect.poll(() => attr('circle', 'cx')).toEqual([20, 280])
})

test('reserves space for axis labels and hides the ones that do not fit', async () => {
  const [show, setShow] = createSignal(true)
  const days = Array.from({ length: 40 }, (_, i) => ({ day: `Day ${i}`, a: i }))
  mount(() => (
    <Chart data={days} width={400} height={200}>
      <Show when={show()}>
        <Axis axis="x" position="bottom" dataKey="day">
          <AxisLabel />
          <AxisGrid />
        </Axis>
      </Show>
      <Point dataKey="a" />
    </Chart>
  ))

  await expect.poll(() => labels().at(-1)).toBe('Day 39')
  await expect.poll(() => labels().length).toBeLessThan(8)
  expect(all('[data-sc-axis-grid]')).toHaveLength(labels().length)
  await expect.poll(() => attr('circle', 'cy')[0]).toBeLessThan(180)

  setShow(false)
  await expect.poll(() => attr('circle', 'cy')[0]).toBe(192)
})

test('applies user defined axis ranges and releases them again', async () => {
  const [range, setRange] = createSignal<'auto' | [number, number]>([0, 60])
  mount(() => (
    <Chart data={data} width={400} height={200}>
      <Axis axis="y" position="left" axisRange={range()}>
        <AxisLabel interval={1} />
      </Axis>
      <Line dataKey="a" />
    </Chart>
  ))

  await expect.poll(() => labels().at(-1)).toBe('60')
  setRange('auto')
  await expect.poll(() => labels().at(-1)).toBe('30')
})

test('stacks series and restacks when data changes or a series is removed', async () => {
  const [values, setValues] = createSignal(data)
  const [showA, setShowA] = createSignal(true)
  mount(() => (
    <Chart data={values()} width={400} height={200} inset={0}>
      <Show when={showA()}>
        <Area dataKey="a" stackId="stack" />
        <Point dataKey="a" stackId="stack" class="a" />
      </Show>
      <Area dataKey="b" stackId="stack" />
      <Point dataKey="b" stackId="stack" class="b" />
    </Chart>
  ))

  // Every stack adds up to 50
  await expect.poll(() => attr('.b', 'cy')).toEqual([0, 0, 0])
  expect(attr('.a', 'cy')).toEqual([160, 120, 80])

  setValues([
    { day: 'Mon', a: 50, b: 50 },
    { day: 'Tue', a: 25, b: 25 },
  ])
  await expect.poll(() => attr('.b', 'cy')).toEqual([0, 100])
  expect(attr('.a', 'cy')).toEqual([100, 150])

  setShowA(false)
  await expect.poll(() => attr('.b', 'cy')).toEqual([0, 100])
  expect(all('.a')).toHaveLength(0)
})

test('shares the band between bars and stacks', async () => {
  const [showB, setShowB] = createSignal(true)
  mount(() => (
    <Chart
      data={data}
      width={300}
      height={200}
      inset={0}
      barConfig={{ bandGap: 0, barGap: 0 }}
    >
      <Bar dataKey="a" class="a" />
      <Show when={showB()}>
        <Bar dataKey="b" class="b" />
      </Show>
    </Chart>
  ))

  await expect.poll(() => attr('.b', 'x')).toEqual([50, 150, 250])
  expect(attr('.a', 'x')).toEqual([0, 100, 200])
  expect(attr('.a', 'height')).toEqual([50, 100, 150])

  setShowB(false)
  await expect.poll(() => attr('.a', 'width')).toEqual([100, 100, 100])
})

test('tracks the pointer with cursor, tooltip and active point', async () => {
  let svg!: SVGSVGElement
  mount(() => (
    <Chart ref={svg} data={data} inset={0}>
      <Axis axis="x" position="bottom" dataKey="day">
        <AxisCursor />
        <AxisTooltip style="color: red">
          {(props) => <span>{props.data.day}</span>}
        </AxisTooltip>
      </Axis>
      <Point dataKey="a" r={4} activeProps={{ r: 8 }} />
    </Chart>
  ))
  await expect.poll(() => attr('circle', 'cx')).toEqual([0, 200, 400])

  const tooltip = container.querySelector<HTMLElement>(
    '[data-sc-axis-tooltip]',
  )!
  expect(tooltip.closest('[data-sc-wrapper]')).not.toBeNull()
  expect(tooltip.style.opacity).toBe('0')
  expect(tooltip.style.color).toBe('red')

  const { left, top } = svg.getBoundingClientRect()
  svg.dispatchEvent(
    new MouseEvent('mousemove', {
      bubbles: true,
      clientX: left + 210,
      clientY: top + 50,
    }),
  )
  await expect.poll(() => tooltip.textContent).toBe('Tue')
  expect(tooltip.style.opacity).toBe('1')
  expect(tooltip.style.transform).toBe('translate3d(216px, 66px, 0px)')
  expect(attr('[data-sc-axis-cursor]', 'x1')).toEqual([200])
  expect(attr('circle', 'r')).toEqual([4, 8, 4])
  expect(attr('[data-active]', 'cx')).toEqual([200])

  svg.dispatchEvent(new MouseEvent('mouseleave'))
  await expect.poll(() => tooltip.style.opacity).toBe('0')
  expect(attr('circle', 'r')).toEqual([4, 4, 4])
})
