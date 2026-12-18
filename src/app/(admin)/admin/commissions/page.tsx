'use client'

import { useState } from 'react'
import {
  Percent,
  CheckCircle2,
  Save,
  Sparkles,
  Info,
  ShieldCheck,
  TrendingUp,
  Camera,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const CP3_PACKAGES = [
  {
    name: 'FLASHY EXPRESS',
    slug: 'flashy-express',
    price: 350000,
    takeRate: 15,
    platformFee: 52500,
    photographerNet: 297500,
    icon: '⚡',
    color: 'text-violet-700',
    bg: 'bg-violet-50',
    border: 'border-violet-200',
  },
  {
    name: 'FLASHY CASUAL',
    slug: 'flashy-casual',
    price: 800000,
    takeRate: 15,
    platformFee: 120000,
    photographerNet: 680000,
    icon: '📷',
    color: 'text-pink-700',
    bg: 'bg-pink-50',
    border: 'border-pink-200',
  },
  {
    name: 'FLASHY PRO',
    slug: 'flashy-pro',
    price: 1500000,
    takeRate: 15,
    platformFee: 225000,
    photographerNet: 1275000,
    icon: '🎯',
    color: 'text-orange-700',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    isPopular: true,
  },
  {
    name: 'FLASHY SIGNATURE',
    slug: 'flashy-signature',
    price: 3200000,
    takeRate: 15,
    platformFee: 480000,
    photographerNet: 2720000,
    icon: '👑',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
]

function formatVND(n: number) {
  return n.toLocaleString('vi-VN') + '₫'
}

export default function AdminCommissionsPage() {
  const [saved, setSaved] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Cấu Hình Hoa Hồng Sàn (Commission Engine)
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Chính sách Take Rate 15% cố định • Thợ nhận 85% giá gói + 100% phụ phí Add-ons / Di chuyển
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
          <span>Đã lưu thành công cấu hình hoa hồng! Sổ cái đã ghi nhận snapshot quy tắc mới.</span>
        </div>
      )}

      {/* Policy Banner */}
      <Card className="rounded-3xl border-slate-200 bg-white p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-slate-700" />
          <h2 className="font-bold text-slate-900 text-base">Chính Sách Take Rate — Cố Định 15%</h2>
          <Badge className="bg-slate-100 text-slate-800 rounded-full text-xs font-bold ml-auto">Đang áp dụng</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-xs">
          <div className="pt-3 sm:pt-0 sm:pr-4">
            <span className="font-black text-slate-900 text-xl block mb-0.5">15%</span>
            <strong className="text-slate-800 text-sm block">Phí Sàn FLASHY</strong>
            <p className="text-xs text-slate-600 mt-1 text-pretty">
              Trích cố định 15% từ giá gói gốc. Áp dụng đồng nhất cho tất cả 4 gói{'\u00A0'}tiêu{'\u00A0'}chuẩn.
            </p>
          </div>
          <div className="pt-3 sm:pt-0 sm:px-4">
            <span className="font-black text-emerald-700 text-xl block mb-0.5">85%</span>
            <strong className="text-slate-800 text-sm block">Thù Lao Thợ Thực Nhận</strong>
            <p className="text-xs text-slate-600 mt-1">
              Nhiếp ảnh gia nhận 85% từ giá gói gốc sau khi trừ phí sàn.
            </p>
          </div>
          <div className="pt-3 sm:pt-0 sm:pl-4">
            <span className="font-black text-emerald-700 text-xl block mb-0.5">100%</span>
            <strong className="text-slate-800 text-sm block">Phụ Phí Add-ons</strong>
            <p className="text-xs text-slate-600 mt-1">
              Thợ nhận 100% phụ phí Add-ons / Di chuyển. FLASHY không trích hoa hồng phụ phí.
            </p>
          </div>
        </div>
      </Card>

      {/* Package Revenue Breakdown */}
      <Card className="rounded-3xl border-slate-200 bg-white p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp className="w-5 h-5 text-slate-700" />
          <h2 className="font-bold text-slate-900 text-base">Phân Tích Doanh Thu Theo 4 Gói Tiêu Chuẩn</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 uppercase text-xs">
                <th className="pb-3 font-bold pr-4">Gói Dịch Vụ</th>
                <th className="pb-3 font-bold pr-4">Giá niêm yết</th>
                <th className="pb-3 font-bold pr-4">Phí sàn (15%)</th>
                <th className="pb-3 font-bold text-right">Thợ nhận (85%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {CP3_PACKAGES.map((pkg) => (
                <tr key={pkg.slug} className="hover:bg-slate-50/70">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg" aria-hidden="true">{pkg.icon}</span>
                      <span className="font-black text-xs text-slate-900">{pkg.name}</span>
                      {pkg.isPopular && (
                        <Badge className="bg-orange-700 text-white rounded-full text-xs font-bold px-2.5 py-0.5">
                          Phổ biến
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 font-bold text-slate-900">{formatVND(pkg.price)}</td>
                  <td className="py-3.5 pr-4 font-bold text-rose-700">{formatVND(pkg.platformFee)}</td>
                  <td className="py-3.5 font-black text-emerald-700 text-right relative left-px">{formatVND(pkg.photographerNet)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-600">
          <p className="flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-600 mt-0.5 flex-shrink-0" />
            <span>Ngoài ra, Thợ nhận <strong>100% toàn bộ phụ phí Add-ons</strong> (Makeup &amp; Hair, Di chuyển ngoại thành, Express Delivery, v.v.). FLASHY không trích hoa hồng trên phụ phí.</span>
          </p>
        </div>
      </Card>

      {/* Bonus / Incentive Programs */}
      <Card className="rounded-3xl border-slate-200 bg-white p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <h2 className="font-bold text-slate-900 text-base -ml-1">Chương Trình Khuyến Khích Đặc Biệt</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 text-xs">
          <div className="pt-3 sm:pt-0 sm:pr-4">
            <span className="font-black text-emerald-700 text-lg block mb-0.5">0% Phí</span>
            <strong className="text-slate-800 text-sm block">Thưởng Star of the Quarter</strong>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Nhiếp ảnh gia đạt danh hiệu &quot;Star of the Quarter&quot; được miễn toàn bộ phí sàn trong tháng thưởng. Áp dụng tự động theo hệ thống xếp hạng.
            </p>
          </div>

          <div className="pt-3 sm:pt-0 sm:pl-4">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Camera className="w-4 h-4 text-blue-700" />
              <span className="font-black text-blue-700 text-lg">Escrow 48h</span>
            </div>
            <strong className="text-slate-800 text-sm block">Bảo Vệ Thanh Toán</strong>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Tiền được giữ an toàn 48h sau bàn giao. Tự động giải ngân cho thợ nếu không có khiếu nại. Bảo vệ quyền lợi cả 2 bên.
            </p>
          </div>
        </div>
      </Card>

      {/* Save button */}
      <form onSubmit={handleSave}>
        <div className="flex justify-end">
          <Button type="submit" className="bg-brand hover:opacity-90 rounded-xl font-bold text-xs h-11 px-8 text-white shadow-md">
            <Save className="w-4 h-4 mr-1.5" />
            Lưu cấu hình hoa hồng
          </Button>
        </div>
      </form>

    </div>
  )
}
