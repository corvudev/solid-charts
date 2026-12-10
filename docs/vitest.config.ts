import { fileURLToPath } from 'node:url'
import solid from '@solidjs/vite-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url))

export default defineConfig({
  plugins: [solid()],
  resolve: {
    alias: { '@assets': src('assets'), '@components': src('components') },
  },
  test: {
    include: ['test/**/*.test.tsx'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      screenshotFailures: false,
    },
  },
})
