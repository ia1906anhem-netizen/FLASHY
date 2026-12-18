'use client'

import { useState, useEffect } from 'react'
import {
  Landmark,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Image as ImageIcon,
  X,
} from 'lucide-react'
import { formatVND } from '@/lib/utils'
import { VIETQR_BANK_CONFIG } from '@/lib/constants/payment'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  getStoredBookings,
  updateStoredBookingStatus,
  type PersistentBooking,
} from '@/lib/data/booking-store'

type DepositTab = 'pending' | 'approved' | 'rejected'

const APPROVED_DEPOSIT_STATUSES: PersistentBooking['status'][] = [
  'ESCROW_LOCKED',
  'PAID_ESCROW',
  'CONFIRMED',
  'PHOTOGRAPHER_ARRIVED',
  'SHOOTING',
  'EDITING',
  'DELIVERED',
  'PHOTOS_DELIVERED',
  'APPROVED',
  'ACCEPTED',
  'SETTLED',
  'COMPLETED',
]

export default function AdminDepositsPage() {
  const [bookings, setBookings] = useState<PersistentBooking[]>([])
  const [activeTab, setActiveTab] = useState<DepositTab>('pending')
  const [search, setSearch] = useState('')
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null)

  const loadBookings = () => {
    setBookings(getStoredBookings())
  }

  useEffect(() => {
    loadBookings()
    window.addEventListener('flashy_bookings_updated', loadBookings)
    window.addEventListener('flashy_admin_updated', loadBookings)
    window.addEventListener('storage', loadBookings)
    return () => {
      window.removeEventListener('flashy_bookings_updated', loadBookings)
      window.removeEventListener('flashy_admin_updated', loadBookings)
      window.removeEventListener('storage', loadBookings)
    }
  }, [])

  const pendingList = bookings.filter((b) => b.status === 'PENDING_CONFIRMATION')
  const approvedList = bookings.filter((b) => APPROVED_DEPOSIT_STATUSES.includes(b.status))
  const rejectedList = bookings.filter(
    (b) =>
      (b.status === 'PENDING_DEPOSIT' || b.status === 'PENDING_PAYMENT') &&
      Boolean(b.deposit_reject_note)
  )

  const baseList =
    activeTab === 'pending'
      ? pendingList
      : activeTab === 'approved'
      ? approvedList
      : rejectedList

  const filtered = baseList.filter((b) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      b.id.toLowerCase().includes(q) ||
      (b.booking_number && b.booking_number.toLowerCase().includes(q)) ||
      b.customer_name.toLowerCase().includes(q) ||
      b.photographer_name.toLowerCase().includes(q) ||
      (b.deposit_reference && b.deposit_reference.toLowerCase().includes(q))
    )
  })

  const handleConfirmDeposit = (bookingId: string) => {
    updateStoredBookingStatus(bookingId, 'ESCROW_LOCKED', {
      deposited_at: Date.now(),
      deposit_reject_note: undefined,
    })
    setRejectingId(null)
    setRejectReason('')
  }

  const openRejectForm = (bookingId: string) => {
    setRejectingId(bookingId)
    setRejectReason('Chưa nhận được tiền cọc. Vui lòng kiểm tra lại số tiền và nội dung chuyển khoản.')
  }

  const handleConfirmReject = (bookingId: string) => {
    const note =
      rejectReason.trim() ||
      'Chưa nhận được tiền cọc. Vui lòng kiểm tra lại số tiền và nội dung chuyển khoản.'
    updateStoredBookingStatus(bookingId, 'PENDING_DEPOSIT', {
      deposit_reject_note: note,
    })
    setRejectingId(null)
    setRejectReason('')
  }

  const formatClaimTime = (ts?: number, fallback?: string) => {
    const date = ts ? new Date(ts) : fallback ? new Date(fallback) : null
    if (!date || isNaN(date.getTime())) return '—'
    return date.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    })
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Duyệt Đặt Cọc VietQR SHB
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Đối soát giao dịch chuyển khoản đặt cọc 30% và khóa ký quỹ Escrow để thợ nhận lịch
          </p>
        </div>

        <div className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-sm">
          TK nhận cọc: <span className="font-bold text-slate-900">{VIETQR_BANK_CONFIG.BANK_NAME}</span> •{' '}
          <span className="font-mono font-bold text-slate-900">{VIETQR_BANK_CONFIG.ACCOUNT_NO}</span> ({VIETQR_BANK_CONFIG.ACCOUNT_NAME})
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'pending'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Chờ duyệt ({pendingList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('approved')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'approved'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Đã xác nhận cọc ({approvedList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rejected')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'rejected'
                ? 'bg-rose-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Từ chối / Chưa nhận tiền ({rejectedList.length})
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên khách, thợ..."
            className="pl-9 h-10 rounded-xl text-xs"
          />
        </div>
      </div>

      {/* Deposits Table */}
      <Card className="rounded-3xl border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-700" />
            Danh Sách Yêu Cầu Đặt Cọc
          </h2>
          <span className="text-xs font-semibold text-slate-600">
            Hiển thị {filtered.length} yêu cầu
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Clock className="w-8 h-8 text-slate-500 mx-auto mb-2.5" />
            <p className="text-sm font-bold text-slate-900">
              {activeTab === 'pending'
                ? 'Không có đơn nào đang chờ duyệt cọc'
                : activeTab === 'approved'
                ? 'Chưa có đơn nào đã xác nhận cọc'
                : 'Không có đơn nào bị từ chối cọc'}
            </p>
            <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
              Khi khách hàng chuyển khoản VietQR SHB và bấm xác nhận, yêu cầu đối soát sẽ hiển thị ngay tại đây.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 uppercase text-xs">
                  <th className="pb-3 font-bold pr-3">Mã Đơn</th>
                  <th className="pb-3 font-bold pr-3">Khách &amp; Nhiếp Ảnh Gia</th>
                  <th className="pb-3 font-bold pr-3">Số Tiền Cọc</th>
                  <th className="pb-3 font-bold pr-3">Nội Dung CK / Tham Chiếu SHB</th>
                  <th className="pb-3 font-bold pr-3">Ảnh Minh Chứng</th>
                  <th className="pb-3 font-bold pr-3">Trạng Thái</th>
                  <th className="pb-3 font-bold text-right">Hành Động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filtered.map((b) => {
                  const isPending = b.status === 'PENDING_CONFIRMATION'
                  const isApproved = APPROVED_DEPOSIT_STATUSES.includes(b.status)
                  const transferContent = b.booking_number || b.id
                  const depositAmount = b.deposit_amount || Math.round((b.total_amount || 0) * 0.3)

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 pr-3">
                        <span className="font-mono font-bold text-slate-900 block">
                          {transferContent}
                        </span>
                        <span className="text-xs text-slate-600">
                          {formatClaimTime(b.deposit_claimed_at, b.created_at)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-bold text-slate-900">{b.customer_name}</p>
                        <p className="text-xs text-slate-600">Thợ: {b.photographer_name}</p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-black text-slate-900">{formatVND(depositAmount)}</p>
                        <p className="text-xs text-slate-600">Tổng: {formatVND(b.total_amount)}</p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-mono font-bold text-slate-900">{transferContent}</p>
                        {b.deposit_reference && (
                          <p className="text-xs text-slate-600 font-mono">
                            Ref SHB: {b.deposit_reference}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 pr-3">
                        {b.deposit_proof_url ? (
                          <button
                            type="button"
                            onClick={() => setPreviewProofUrl(b.deposit_proof_url || null)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 underline hover:text-emerald-700"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            Xem ảnh bill
                          </button>
                        ) : (
                          <span className="text-xs text-slate-600">Không đính kèm</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-3">
                        {isPending ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                            Chờ duyệt cọc
                          </span>
                        ) : isApproved ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            Đã duyệt - Escrow đang giữ
                          </span>
                        ) : (
                          <div>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                              Từ chối
                            </span>
                            {b.deposit_reject_note && (
                              <p className="text-xs text-rose-700 mt-1 max-w-[200px]">
                                {b.deposit_reject_note}
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 text-right">
                        {isPending ? (
                          <div className="space-y-2 flex flex-col items-end">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleConfirmDeposit(b.id)}
                                className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold h-8 px-3"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                Xác nhận đã nhận tiền
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openRejectForm(b.id)}
                                className="border-rose-300 text-rose-800 hover:bg-rose-50 rounded-lg text-xs font-bold h-8 px-3"
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" />
                                Từ chối
                              </Button>
                            </div>

                            {rejectingId === b.id && (
                              <div className="w-full max-w-xs pt-2 border-t border-slate-200 text-left space-y-2">
                                <Input
                                  value={rejectReason}
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  placeholder="Nhập lý do từ chối..."
                                  className="h-8 text-xs rounded-lg"
                                />
                                <div className="flex justify-end gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setRejectingId(null)}
                                    className="h-7 px-2.5 text-xs rounded-lg"
                                  >
                                    Hủy
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => handleConfirmReject(b.id)}
                                    className="bg-rose-700 hover:bg-rose-800 text-white h-7 px-2.5 text-xs font-bold rounded-lg"
                                  >
                                    Xác nhận từ chối
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Proof Image Lightbox */}
      {previewProofUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setPreviewProofUrl(null)}
        >
          <div
            className="bg-white rounded-2xl p-4 max-w-lg w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Ảnh minh chứng chuyển khoản</h3>
              <button
                type="button"
                onClick={() => setPreviewProofUrl(null)}
                className="p-1 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Đóng xem ảnh"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewProofUrl}
              alt="Minh chứng chuyển khoản"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  )
}
