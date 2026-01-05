
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // Ensuring process.env is defined for the Gemini SDK in browser builds
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY || ''),
  },
});
