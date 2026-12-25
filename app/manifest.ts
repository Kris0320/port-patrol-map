import type { MetadataRoute } from 'next'
import { COLORS } from '@/lib/colors'

/** Added to a home screen, the page opens full screen like an app. The iPad and iPhone icon is apple-icon.png: a full square, iOS rounds it. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '港区设备态势',
    short_name: '港区设备态势',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'zh-CN',
    background_color: COLORS.sea,
    theme_color: COLORS.panel,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
