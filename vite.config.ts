import { defineConfig } from 'vite'
const target = 'http://127.0.0.1:8080'
export default defineConfig({
  server: {
    proxy: { '/api': target, '/docs': target, '/openapi.yaml': target },
  },
})
