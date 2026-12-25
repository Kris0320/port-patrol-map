import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '港区设备态势',
  description: 'AI 对话与态势地图协同的巡检流程演示，数据均为模拟。',
  robots: { index: false, follow: false },
  // From the home screen: full screen, with a black status bar above the page, not over it.
  appleWebApp: { capable: true, title: '港区设备态势', statusBarStyle: 'black' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
