import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FLASHY - Marketplace Nhiếp Ảnh',
    short_name: 'FLASHY',
    description: 'Đặt lịch nhiếp ảnh gia nhanh chóng, bảo đảm thanh toán Escrow 100%.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#e11d48',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
