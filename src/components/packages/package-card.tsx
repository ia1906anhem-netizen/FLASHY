'use client'

import React from 'react'
import Link from 'next/link'
import {
  Smartphone,
  Camera,
  Clock,
  Sparkles,
  Zap,
  CheckCircle2,
  Calendar,
  Layers,
  UserCheck,
  ShieldCheck,
  ArrowRight
} from 'lucide-react'
import { ServicePackage } from '@/types'
import { formatVND } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface PackageCardProps {
  pkg: ServicePackage
  index?: number
  isSelected?: boolean
  onSelect?: (pkg: ServicePackage) => void
  onBookNow?: (pkg: ServicePackage) => void
  actionHref?: string
  actionLabel?: string
  compact?: boolean
  className?: string
}

export function PackageCard({
  pkg,
  index = 0,
  isSelected = false,
  onSelect,
  onBookNow,
  actionHref,
  actionLabel = 'Đặt lịch gói này',
  compact = false,
  className = '',
}: PackageCardProps) {
  const isExpress = pkg.slug.includes('express')
  const isCasual = pkg.slug.includes('casual')
  const isPro = pkg.slug.includes('pro')
  const isSignature = pkg.slug.includes('signature')
  const isPopular = pkg.is_popular || isCasual

  // Device icon helper
  const renderDeviceIcon = () => {
    if (isExpress) return <Smartphone className="w-4 h-4 text-slate-700 flex-shrink-0" />
    if (isSignature) return <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0" />
    return <Camera className="w-4 h-4 text-indigo-600 flex-shrink-0" />
  }

  // Tier tag color
  const getBadgeInfo = () => {
    if (isExpress) return { text: '⚡ Giao ảnh trong ngày', bg: 'bg-emerald-700 text-white' }
    if (isCasual) return { text: '🔥 Phổ biến nhất', bg: 'bg-rose-600 text-white' }
    if (isPro) return { text: '⭐ Đạt chuẩn Pro', bg: 'bg-indigo-600 text-white' }
    if (isSignature) return { text: '👑 Đã gồm Makeup & Tóc', bg: 'bg-gradient-to-r from-amber-700 to-rose-700 text-white' }
    return { text: `Gói ${index + 1}`, bg: 'bg-slate-800 text-white' }
  }

  const badge = getBadgeInfo()

  return (
    <Card
      onClick={() => onSelect?.(pkg)}
      className={`relative flex flex-col justify-between rounded-3xl overflow-hidden transition-all duration-300 ${
        isSelected
          ? 'border-2 border-slate-900 shadow-xl bg-white ring-4 ring-slate-200'
          : isPopular
          ? 'border-2 border-rose-500/80 shadow-lg bg-white hover:border-rose-600 hover:shadow-xl'
          : 'border border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
      } ${onSelect ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Top Banner Badge */}
      <div className={`absolute top-0 right-0 font-bold text-xs px-3.5 py-1 rounded-bl-2xl shadow-sm ${badge.bg}`}>
        {badge.text}
      </div>

      <CardContent className="p-6 flex-1 flex flex-col justify-between">
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="mb-4">
            <div className="pr-16">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                GÓI {index + 1}
              </span>
            </div>
            <h2 className="text-xl lg:text-lg xl:text-xl font-black text-slate-900 mt-2 tracking-tight md:min-h-[1.75rem] text-balance">
              {pkg.name}
            </h2>
            <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed md:min-h-[2.5rem]">
              {pkg.description}
            </p>
          </div>

          {/* Pricing */}
          <div className="mb-5 pb-5 border-b border-slate-100">
            <div className="flex items-baseline gap-1 flex-nowrap">
              <span className="text-2xl lg:text-[19px] xl:text-2xl font-black text-slate-900 tracking-tight whitespace-nowrap">
                {formatVND(pkg.base_price)}
              </span>
              <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">/ buổi chụp</span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5 font-medium text-balance">
              Giá niêm yết minh bạch • Không phí ẩn
            </p>
          </div>

          {/* CP3 Specification Fields List */}
          <div className="flex-1 flex flex-col divide-y divide-slate-100 text-xs mb-6">
            {/* 1. Thiết bị */}
            <div className="flex items-start gap-2.5 py-2.5 first:pt-0 md:min-h-[80px]">
              <div className="-mt-[0.4px]">{renderDeviceIcon()}</div>
              <div className="flex-1 min-w-0">
                <span className="text-[11px] uppercase font-bold text-slate-600 block tracking-wider">
                  Thiết bị sử dụng
                </span>
                <p className="text-slate-800 font-semibold text-xs leading-snug text-pretty">
                  {pkg.equipment || 'Thiết bị chụp chuyên nghiệp'}
                </p>
              </div>
            </div>

            {/* 2. Thời lượng & Phân khúc thợ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2.5 md:min-h-[64px]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-600 flex-shrink-0" />
                <div className="min-w-0 ml-[2px]">
                  <span className="text-[11px] uppercase font-bold text-slate-600 block tracking-wider">
                    Thời lượng
                  </span>
                  <span className="font-bold text-slate-800 text-xs">
                    {pkg.duration_text || `${pkg.duration_minutes} phút`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] uppercase font-bold text-slate-600 block tracking-wider">
                    Phân khúc thợ
                  </span>
                  <span className="font-bold text-slate-800 text-xs truncate block" title={pkg.photographer_tier}>
                    {pkg.photographer_tier || 'Nhiếp ảnh gia FLASHY'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Sản phẩm bàn giao */}
            <div className={`flex items-start gap-2.5 py-2.5 ${isExpress ? 'md:min-h-[76px]' : 'md:min-h-[92px]'}`}>
              <Layers className="w-4 h-4 text-slate-700 flex-shrink-0 -mt-[0.4px]" />
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-700 block tracking-wider">
                  Sản phẩm bàn giao
                </span>
                <p className="text-slate-800 font-semibold text-xs leading-snug">
                  {pkg.deliverables || `${pkg.original_photos}+ file gốc, ${pkg.edited_photos} ảnh chỉnh màu`}
                </p>
              </div>
            </div>

            {/* 4. Hạn trả ảnh */}
            <div className="flex items-start gap-2.5 py-2.5 md:min-h-[82px]">
              <Calendar className="w-4 h-4 text-emerald-600 flex-shrink-0 -mt-[0.4px]" />
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-600 block tracking-wider">
                  Hạn trả ảnh
                </span>
                <p className="text-emerald-700 font-bold text-xs leading-snug text-pretty">
                  {pkg.delivery_time || `${pkg.delivery_days} ngày`}
                </p>
              </div>
            </div>

            {/* 5. Dịch vụ bao gồm */}
            <div className="flex-1 flex items-start gap-2.5 py-2.5 last:pb-0 md:min-h-[92px]">
              <CheckCircle2 className="w-4 h-4 text-amber-600 flex-shrink-0 -mt-[0.4px]" />
              <div>
                <span className="text-[11px] uppercase font-bold text-amber-700 block tracking-wider">
                  Dịch vụ bao gồm
                </span>
                <p className="text-slate-700 text-xs leading-relaxed font-medium">
                  {pkg.service_includes || 'Hướng dẫn tạo dáng, di chuyển nội thành'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          {actionHref ? (
            <Link href={actionHref} className="block w-full">
              <Button
                className={`w-full rounded-2xl font-bold text-xs h-12 shadow-sm transition-all ${
                  isPopular || isSignature
                    ? 'bg-brand text-white hover:opacity-90'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {actionLabel}
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          ) : onBookNow ? (
            <Button
              onClick={() => onBookNow(pkg)}
              className={`w-full rounded-2xl font-bold text-xs h-12 shadow-sm transition-all ${
                isPopular || isSignature
                  ? 'bg-brand text-white hover:opacity-90'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              {actionLabel}
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          ) : onSelect ? (
            <Button
              variant={isSelected ? 'default' : 'outline'}
              className={`w-full rounded-2xl font-bold text-xs h-11 ${
                isSelected ? 'bg-brand text-white' : 'border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              {isSelected ? '✓ Đang chọn gói này' : 'Chọn gói này'}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
