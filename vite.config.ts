import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { mathAssets } from './scripts/math-assets.mjs'

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, '.', 'STUDY_').STUDY_PUBLIC_BASE || '/',
  plugins: [react(), mathAssets()],
}))
