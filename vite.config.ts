import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  // For GitHub Pages - set to repo name if not using custom domain
  // e.g., base: '/repo-name/'
  base: './',
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
