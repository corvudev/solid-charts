import { type JSX, render } from '@solidjs/web'
import {
  Area,
  Axis,
  AxisGrid,
  AxisLabel,
  Bar,
  Chart,
  Line,
  Point,
} from '@src/index'
import { Show, createSignal, flush } from 'solid-js'
import { attribution } from 'solid-js/attribution'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// Solid only looks for repeated and wasted work while this is enabled. Its
// time budget warnings depend on the machine, so only these codes are checked.
const CODES =
  /EFFECT_RELAY_TEAR|UNSTABLE_LIST_IDENTITY|UNSTABLE_MEMO_OUTPUT|WASTED_RECOMPUTE/

let container: HTMLDivElement
let dispose: (() => void) | undefined

const mount = (chart: () => JSX.Element) => {
  dispose = render(chart, container)
}

const rows = (seed: number) =>
  Array.from({ length: 6 }, (_, i) => ({
    day: `Day ${i}`,
    a: ((i * 7 + seed * 13) % 50) + seed * 10,
    b: ((i * 11 + seed * 5) % 40) + 5,
  }))

const all = (selector: string) => [...container.querySelectorAll(selector)]
const attr = (selector: string, name: string) =>
  all(selector).map((element) => Number(element.getAttribute(name)))

const frame = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  )

/** Some warnings only show up after a few updates. */
const update = async (change: (i: number) => void) => {
  await frame()
  for (let i = 1; i <= 12; i++) {
    change(i)
    await frame()
  }
}

beforeEach(() => {
  attribution.enable({ log: false })
  vi.spyOn(console, 'warn')
  container = document.createElement('div')
  container.style.cssText = 'width: 400px; height: 200px; font: 16px monospace'
  document.body.append(container)
})

afterEach(() => {
  dispose?.()
  dispose = undefined
  container.remove()
  attribution.disable()
  const warnings = vi
    .mocked(console.warn)
    .mock.calls.map(([message]) => String(message))
  vi.restoreAllMocks()
  expect(warnings.filter((message) => CODES.test(message))).toEqual([])
})

test('updates axes and labels without repeated work', async () => {
  const [data, setData] = createSignal(rows(0))
  mount(() => (
    <Chart data={data()}>
      <Axis axis="y" position="left">
        <AxisLabel />
        <AxisGrid />
      </Axis>
      <Axis axis="x" position="bottom" dataKey="day">
        <AxisLabel />
      </Axis>
      <Line dataKey="a" />
      <Point dataKey="a" />
    </Chart>
  ))
  await update((i) => setData(rows(i)))
})

test('updates stacks and bars without repeated work', async () => {
  const [data, setData] = createSignal(rows(0))
  mount(() => (
    <Chart data={data()}>
      <Axis axis="y" position="left">
        <AxisLabel />
      </Axis>
      <Area dataKey="a" stackId="areas" />
      <Line dataKey="a" stackId="areas" />
      <Area dataKey="b" stackId="areas" />
      <Bar dataKey="a" stackId="bars" />
      <Bar dataKey="b" stackId="bars" />
    </Chart>
  ))
  await update((i) => setData(rows(i)))
})

test('updates user defined axis ranges without repeated work', async () => {
  const [max, setMax] = createSignal(10)
  mount(() => (
    <Chart data={[1, 5, 3]}>
      <Axis axis="y" position="left" axisRange={[0, max()]}>
        <AxisLabel />
      </Axis>
      <Point />
    </Chart>
  ))
  await update((i) => setMax(10 + i * 30))
})

test('does nothing when new data has the same values', async () => {
  const [data, setData] = createSignal(rows(1))
  mount(() => (
    <Chart data={data()}>
      <Axis axis="y" position="left">
        <AxisLabel />
      </Axis>
      <Point dataKey="a" />
      <Bar dataKey="b" />
    </Chart>
  ))
  await update(() => setData(rows(1)))
})

test('keeps points and bars in the DOM when data changes', async () => {
  const [data, setData] = createSignal([0, 5, 10])
  mount(() => (
    <Chart data={data()} inset={0}>
      <Bar />
      <Point />
    </Chart>
  ))
  await expect.poll(() => attr('circle', 'cy')).toEqual([200, 100, 0])
  const elements = all('circle, rect')
  expect(elements).toHaveLength(6)

  setData([100, 50, 0])
  flush()
  expect(attr('circle', 'cy')).toEqual([0, 100, 200])
  expect(attr('rect', 'height')).toEqual([200, 100, 0])
  expect(all('circle, rect')).toEqual(elements)
})

test('restacks when one of two series with the same data key is removed', async () => {
  const [data, setData] = createSignal([{ a: 10, b: 40 }])
  const [showLine, setShowLine] = createSignal(true)
  mount(() => (
    <Chart data={data()} inset={0}>
      <Axis axis="y" position="left" axisRange={[0, 100]} />
      <Show when={showLine()}>
        <Line dataKey="a" stackId="stack" />
      </Show>
      <Area dataKey="a" stackId="stack" />
      <Point dataKey="b" stackId="stack" />
    </Chart>
  ))
  await expect.poll(() => attr('circle', 'cy')).toEqual([100])

  setShowLine(false)
  setData([{ a: 20, b: 40 }])
  await expect.poll(() => attr('circle', 'cy')).toEqual([80])
  setData([{ a: 60, b: 40 }])
  await expect.poll(() => attr('circle', 'cy')).toEqual([0])
})
