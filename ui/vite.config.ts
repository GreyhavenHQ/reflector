import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:1250'
  return {
    // Path the app is served under. The Docker image builds with a placeholder
    // that the container replaces at start (UI_BASE_PATH), so one image serves
    // any path. Must start and end with a slash.
    base: env.VITE_BASE_PATH || '/v2/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 3001,
      proxy: {
        // ws: the transcript and user event sockets live under /v1 too.
        '/v1': { target: apiTarget, changeOrigin: true, ws: true },
      },
    },
  }
})
