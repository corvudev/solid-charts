# Patches

Temporary fixes that let the docs run on Solid 2. Nothing in here affects the published `solid-charts` package.

| Patch | Why | Remove when |
| --- | --- | --- |
| `@astrojs/solid-js-renderer` | Backport of [withastro/astro#18923](https://github.com/withastro/astro/pull/18923). Without it, islands that hydrate after another island are rendered from scratch. | `@astrojs/solid-js-renderer` 0.2.1 is released. Also unpin `@astrojs/solid-js` in `docs/package.json`. |
| `@corvu/dialog`, `@corvu/drawer`, `solid-list` | Used by the search dialog and the mobile navigation, only support Solid 1. | corvu supports Solid 2. Also remove the `overrides` and `packageExtensions` in `pnpm-workspace.yaml`. |
| `@corvu/utils`, `solid-dismissible`, `solid-focus-trap`, `solid-presence`, `solid-prevent-scroll`, `solid-transition-size` | Dependencies of the packages above. | Same as above. |

The corvu patches only touch the `.jsx` files that Vite picks up through the `solid` export condition, and only the parts the docs use.
