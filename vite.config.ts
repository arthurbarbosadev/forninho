import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// duas páginas: a de vendas (/) e o aplicativo (/app)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // no localhost, o login usa o servidor do site no ar
  server: { proxy: { '/api': { target: 'https://appfornada.vercel.app', changeOrigin: true } } },
  build: { rollupOptions: { input: { vendas: 'index.html', app: 'app.html' } } },
})
