import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const BASE = '/study-mane-no-particle-workshop/'

export default defineConfig({
  base: BASE,
  plugins: [vue()],
  build: {
    outDir: 'output',
    emptyOutDir: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
