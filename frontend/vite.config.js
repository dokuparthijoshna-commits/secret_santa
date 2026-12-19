import { copyFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-amplify-outputs',
      apply: 'build',
      closeBundle() {
        const outputsFile = resolve(process.cwd(), 'amplify_outputs.json')
        if (existsSync(outputsFile)) {
          copyFileSync(outputsFile, resolve(process.cwd(), 'dist', 'amplify_outputs.json'))
        }
      },
    },
  ],
  server: {
    proxy: {
      '/local-aws': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/local-aws/, ''),
      },
    },
  },
})
