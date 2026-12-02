import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base so the build works from https://cablooo.github.io/saudi-realestate-analysis/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5190 },
});
