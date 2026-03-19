import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
// import vueDevTools from 'vite-plugin-vue-devtools'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE')

  return {
    plugins: [
      vue(),
      vueJsx(),
      // vueDevTools()
    ],
    build: {
      assetsDir: 'static',
      outDir: env.VITE_OUTPUT_DIR || 'dist',
    },
    server: {
      port: parseInt(env.VITE_SERVER_PORT || '3000'),
      proxy: {
        '/api': env.VITE_DEV_API || 'http://127.0.0.1:8000',
        '/media': env.VITE_DEV_API || 'http://127.0.0.1:8000',
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // add your SCSS settings here if needed
        },
      },
    },
  }
})
