import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const repository = process.env.GITHUB_REPOSITORY || ''
  const isPublicPagesBuild = command === 'build' && mode === 'production' &&
    (repository === 'mirasaveher/BrownDust2-L2D-Viewer' || Boolean(env.VITE_ASSET_BASE_URL))
  const revision = process.env.GITHUB_SHA || 'main'
  const externalAssetBase = (env.VITE_ASSET_BASE_URL ||
    `https://raw.githubusercontent.com/mirasaveher/BrownDust2-L2D-Viewer/${revision}/public_final/`).replace(/\/?$/, '/')

  const faviconPlugin = {
    name: 'public-final-favicon',
    transformIndexHtml(html) {
      if (!isPublicPagesBuild) return html
      return html.replace(/href="[^"]*site-logo\.jpg"/, `href="${externalAssetBase}site-logo.jpg"`)
    },
  }

  return {
    plugins: [vue(), faviconPlugin],
    base: env.VITE_BASE_PATH || '/',
    define: {
      'import.meta.env.VITE_ASSET_BASE_URL': JSON.stringify(isPublicPagesBuild ? externalAssetBase : ''),
    },
    publicDir: isPublicPagesBuild ? false : 'public_final',
    server: {
      host: '0.0.0.0',
    },
  }
})
