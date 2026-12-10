import solid from '@solidjs/vite-plugin'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import tsConfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [solid(), tailwind(), tsConfigPaths()],
})
