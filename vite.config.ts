import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-ignore
import { sw } from './scripts/sw-plugin.mjs';
// base './' để chạy được ở mọi đường dẫn con (GitHub Pages)
export default defineConfig({ base: './', plugins: [react(), sw()], build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
