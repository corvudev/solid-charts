// Covers the patched corvu packages, see patches/README.md
import NavDrawer from '@components/topbar/Drawer'
import Search from '@components/topbar/search/Search'
import { type JSX, render } from '@solidjs/web'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'

let container: HTMLDivElement
let dispose: (() => void) | undefined

const mount = (component: () => JSX.Element) => {
  dispose = render(component, container)
}

const trigger = () => container.querySelector('button')!
const dialog = () => document.querySelector<HTMLElement>('[role=dialog]')
const selected = () =>
  [...document.querySelectorAll('[role=option]')].map((option) =>
    option.getAttribute('aria-selected'),
  )

beforeEach(() => {
  // Solid reports reactivity mistakes as console warnings and errors
  vi.spyOn(console, 'warn')
  vi.spyOn(console, 'error')
  container = document.createElement('div')
  document.body.append(container)
})

afterEach(() => {
  dispose?.()
  dispose = undefined
  container.remove()
  expect(console.warn).not.toHaveBeenCalled()
  expect(console.error).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('search dialog traps focus, navigates results and can be reopened', async () => {
  const hit = (title: string) => ({
    document: {
      'hierarchy.lvl0': title,
      hierarchy_camel: [{ lvl0: title }],
      url: `https://solidcharts.dev/docs/${title}/`,
    },
    highlight: {},
  })
  vi.stubGlobal('fetch', async () =>
    Response.json({ grouped_hits: [{ hits: [hit('Axis'), hit('Chart')] }] }),
  )
  mount(() => <Search />)

  for (let i = 0; i < 2; i++) {
    await userEvent.click(trigger())
    await expect.poll(() => document.activeElement?.role).toBe('searchbox')
    expect(document.body.style.overflow).toBe('hidden')

    await userEvent.keyboard('a')
    await expect.poll(selected).toEqual(['true', 'false'])
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(selected).toEqual(['false', 'true'])

    await userEvent.keyboard('{Escape}')
    await expect.poll(dialog).toBeNull()
    await expect.poll(() => document.activeElement).toBe(trigger())
    expect(document.body.style.overflow).toBe('')
  }
})

test('drawer opens, closes and can be reopened', async () => {
  mount(() => (
    <NavDrawer>
      <a href="/docs/">Docs</a>
    </NavDrawer>
  ))

  for (let i = 0; i < 2; i++) {
    await userEvent.click(trigger())
    await expect
      .poll(() => dialog()?.style.transform)
      .toBe('translate3d(0px, 0px, 0px)')
    expect(dialog()?.textContent).toContain('Docs')
    await expect
      .poll(() => dialog()?.contains(document.activeElement))
      .toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.poll(dialog).toBeNull()
  }
})
