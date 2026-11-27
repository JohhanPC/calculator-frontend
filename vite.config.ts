import { configDefaults, defineConfig } from 'vitest/config'
const target = process.env.CALCULATOR_API_PROXY ?? 'http://127.0.0.1:8080'
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'e2e/**'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
  server: {
    proxy: { '/api': target, '/docs': target, '/openapi.yaml': target },
  },
})
