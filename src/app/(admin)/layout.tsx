'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Camera,
  LayoutDashboard,
  Users,
  ShieldCheck,
  Calendar,
  Landmark,
  Lock,
  AlertTriangle,
  BarChart3,
  Percent,
  Ticket,
  Settings,
  Star,
  Sparkles,
  ShieldAlert,
  FileText
} from 'lucide-react'
import { RoleSwitcher } from '@/components/shared/role-switcher'
import { getStoredBookings } from '@/lib/data/booking-store'

const ADMIN_NAV_ITEMS = [
  {
    href: '/admin',
    label: 'Tổng quan sàn (Overview)',
    icon: LayoutDashboard,
    badgeColor: 'text-violet-400',
  },
  {
    href: '/admin/users',
    label: 'Quản lý người dùng',
    icon: Users,
    badgeColor: 'text-cyan-400',
  },
  {
    href: '/admin/kyc',
    label: 'Duyệt định danh KYC',
    icon: ShieldCheck,
    badgeColor: 'text-emerald-400',
  },
  {
    href: '/admin/bookings',
    label: 'Đơn chụp & Lịch hẹn',
    icon: Calendar,
    badgeColor: 'text-pink-400',
  },
  {
    href: '/admin/deposits',
    label: 'Duyệt đặt cọc',
    icon: Landmark,
    badgeColor: 'text-emerald-400',
  },
  {
    href: '/admin/escrow',
    label: 'Giám sát Ký quỹ Escrow',
    icon: Lock,
    badgeColor: 'text-amber-400',
  },
  {
    href: '/admin/disputes',
    label: 'Xử lý tranh chấp',
    icon: AlertTriangle,
    badgeColor: 'text-rose-400',
  },
  {
    href: '/admin/photographers',
    label: 'Nhiếp ảnh gia',
    icon: Camera,
    badgeColor: 'text-purple-400',
  },
  {
    href: '/admin/reviews',
    label: 'Quản lý đánh giá',
    icon: Star,
    badgeColor: 'text-amber-300',
  },
  {
    href: '/admin/analytics',
    label: 'Báo cáo & Phân tích',
    icon: BarChart3,
    badgeColor: 'text-indigo-400',
  },
  {
    href: '/admin/commissions',
    label: 'Cấu hình hoa hồng',
    icon: Percent,
    badgeColor: 'text-teal-400',
  },
  {
    href: '/admin/vouchers',
    label: 'Quản lý Voucher',
    icon: Ticket,
    badgeColor: 'text-yellow-400',
  },
  {
    href: '/admin/sponsored',
    label: 'Quảng cáo & Tài trợ',
    icon: Sparkles,
    badgeColor: 'text-fuchsia-400',
  },
  {
    href: '/admin/reports',
    label: 'Báo cáo vi phạm',
    icon: ShieldAlert,
    badgeColor: 'text-rose-400',
  },
  {
    href: '/admin/audit-logs',
    label: 'Nhật ký kiểm toán',
    icon: FileText,
    badgeColor: 'text-sky-400',
  },
  {
    href: '/admin/settings',
    label: 'Cài đặt hệ thống',
    icon: Settings,
    badgeColor: 'text-slate-400',
  },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [pendingDepositsCount, setPendingDepositsCount] = useState(0)

  useEffect(() => {
    const syncPendingDeposits = () => {
      const count = getStoredBookings().filter((b) => b.status === 'PENDING_CONFIRMATION').length
      setPendingDepositsCount(count)
    }
    syncPendingDeposits()
    window.addEventListener('flashy_bookings_updated', syncPendingDeposits)
    window.addEventListener('flashy_admin_updated', syncPendingDeposits)
    window.addEventListener('storage', syncPendingDeposits)
    return () => {
      window.removeEventListener('flashy_bookings_updated', syncPendingDeposits)
      window.removeEventListener('flashy_admin_updated', syncPendingDeposits)
      window.removeEventListener('storage', syncPendingDeposits)
    }
  }, [])

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 flex flex-col justify-between p-4 flex-shrink-0 border-r border-slate-800">
        <div>
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 px-2 py-3 mb-6 group">
            <div className="w-9 h-9 rounded-xl bg-violet-600 flex items-center justify-center text-white shadow-none group-hover:scale-105 transition-transform">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-black text-white tracking-tight">FLASHY Admin</span>
              <span className="text-xs text-amber-400 block -mt-0.5 font-bold">Control Panel</span>
            </div>
          </Link>

          {/* Navigation Links with Active/Highlight Styling */}
          <nav className="space-y-1 text-xs overflow-y-auto max-h-[calc(100vh-220px)] pr-1 [scrollbar-width:thin] [scrollbar-color:#334155_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const currentPath = pathname ? pathname.replace(/\/$/, '') || '/' : ''
              const targetPath = item.href.replace(/\/$/, '') || '/'
              const isActive =
                targetPath === '/admin'
                  ? currentPath === '/admin'
                  : currentPath === targetPath || currentPath.startsWith(`${targetPath}/`)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 font-medium hover:bg-slate-800/80 hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive
                        ? 'text-white'
                        : item.badgeColor
                    }`}
                  />
                  <span className="flex-1 truncate">
                    {item.href === '/admin/deposits' && pendingDepositsCount > 0
                      ? `${item.label} (${pendingDepositsCount})`
                      : item.label}
                  </span>
                  {item.href === '/admin/deposits' && pendingDepositsCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-slate-950 flex-shrink-0">
                      {pendingDepositsCount}
                    </span>
                  )}
                  {isActive && !(item.href === '/admin/deposits' && pendingDepositsCount > 0) && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Footer info */}
        <div className="pt-4 border-t border-slate-800 text-xs text-slate-300 space-y-2 mt-6">
          <RoleSwitcher currentRole="ADMIN" />
          <div>
            <p className="font-bold text-slate-200">Admin Session Active</p>
            <p className="mt-0.5 text-xs text-slate-300">Audit Logging: Enabled</p>
          </div>
          <Link href="/" className="text-violet-300 hover:underline block pt-1 font-medium">
            ← Thoát về trang chủ
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <main className="min-h-screen p-6 md:p-8">{children}</main>
      </div>
    </div>
  )
}
