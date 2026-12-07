import type { JSX } from '@solidjs/web'
import { merge } from 'solid-js'

/**
 * Fills in defaults for props that are missing or `undefined`.
 * `merge` on its own would let an explicit `undefined` override the default.
 */
const withDefaults = <P extends object, D extends Partial<P>>(
  defaults: D,
  props: P,
) => {
  const defaulted = {}
  for (const key of Object.keys(defaults) as (keyof D & keyof P)[]) {
    Object.defineProperty(defaulted, key, {
      enumerable: true,
      get: () => {
        const value = props[key]
        return value === undefined ? defaults[key] : value
      },
    })
  }
  return merge(props, defaulted) as P & {
    [K in keyof D & keyof P]-?: Exclude<P[K], undefined>
  }
}

const combineStyle = (
  base: JSX.CSSProperties,
  style: JSX.CSSProperties | string | false | null | undefined,
): JSX.CSSProperties => {
  if (typeof style !== 'string') return { ...base, ...(style || {}) }

  const declarations = style.matchAll(/((?:--)?(?:\w+-?)+)\s*:\s*([^;]*)/g)
  return {
    ...base,
    ...Object.fromEntries(declarations.map(([, name, value]) => [name, value])),
  }
}

export { combineStyle, withDefaults }
