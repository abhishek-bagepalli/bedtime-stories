import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Actions sets GITHUB_ACTIONS=true during deployment.
  // This assumes the repository is named "bedtime-stories".
  base: process.env.GITHUB_ACTIONS ? '/bedtime-stories/' : '/',
})
