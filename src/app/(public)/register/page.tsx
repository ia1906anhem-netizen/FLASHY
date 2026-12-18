'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Camera, Lock, Mail, User, Phone, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  clearClientSession,
  persistClientSession,
  registerLocalUser,
  validateEmailFormat,
  validatePhoneFormat,
  type UserRole,
} from '@/lib/auth/local-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'

function RegisterFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialRole: UserRole = searchParams?.get('role') === 'photographer' ? 'PHOTOGRAPHER' : 'CUSTOMER'

  const [role, setRole] = useState<UserRole>(initialRole)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [emailError, setEmailError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setEmailError('')
    setPhoneError('')

    if (!fullName.trim()) {
      setErrorMsg('Vui lòng nhập họ và tên')
      return
    }

    const emailErr = validateEmailFormat(email)
    const phoneErr = validatePhoneFormat(phone)
    if (emailErr || phoneErr) {
      if (emailErr) setEmailError(emailErr)
      if (phoneErr) setPhoneError(phoneErr)
      setErrorMsg(emailErr || phoneErr || 'Vui lòng kiểm tra lại thông tin đăng ký')
      return
    }

    if (password.length < 8) {
      setErrorMsg('Mật khẩu phải có ít nhất 8 ký tự')
      return
    }

    if (!agreeTerms) {
      setErrorMsg('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật')
      return
    }

    setLoading(true)

    try {
      const safeRole: UserRole = role === 'PHOTOGRAPHER' ? 'PHOTOGRAPHER' : 'CUSTOMER'
      const localResult = await registerLocalUser({
        fullName,
        email,
        phone,
        password,
        role: safeRole,
      })

      if (!localResult.ok) {
        setErrorMsg(localResult.error)
        setLoading(false)
        return
      }

      const registeredUser = localResult.user
      const supabase = createClient()
      await supabase.auth.signUp({
        email: registeredUser.email,
        password,
        options: {
          data: {
            full_name: registeredUser.full_name,
            phone: registeredUser.phone,
            role: safeRole,
          },
        },
      }).catch(() => {})

      clearClientSession()

      const sessionRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'session',
          role: safeRole,
          email: registeredUser.email,
          fullName: registeredUser.full_name,
          isNewUser: true,
        }),
      })

      if (!sessionRes.ok) {
        const errData = await sessionRes.json().catch(() => null)
        setErrorMsg(errData?.error || 'Không thể khởi tạo phiên đăng ký. Vui lòng thử lại.')
        setLoading(false)
        return
      }

      persistClientSession({
        id: registeredUser.id,
        email: registeredUser.email,
        full_name: registeredUser.full_name,
        phone: registeredUser.phone,
        role: safeRole,
      })

      setSuccessMsg('Đăng ký tài khoản thành công! Đang chuyển hướng...')
      setTimeout(() => {
        window.location.href = safeRole === 'PHOTOGRAPHER' ? '/photographer/onboarding' : '/customer/dashboard'
      }, 1000)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đã có lỗi xảy ra khi đăng ký tài khoản')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg">
        
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-brand flex items-center justify-center shadow-sm">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black text-slate-900 tracking-tight">FLASHY</span>
          </Link>
          <h1 className="text-2xl font-black text-slate-900">Tạo Tài Khoản Mới</h1>
          <p className="text-xs text-slate-500 mt-1">
            Tham gia cộng đồng nhiếp ảnh hàng đầu Việt Nam
          </p>
        </div>

        <Card className="rounded-3xl border-slate-200 shadow-xl bg-white p-6 md:p-8">
          <CardContent className="p-0">
            {successMsg ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Đăng Ký Thành Công!</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">{successMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleRegister} noValidate className="space-y-4">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                
                {/* Role Switcher */}
                <div className="mb-4">
                  <label className="text-xs font-bold text-slate-700 block mb-2">Tôi muốn tham gia với vai trò:</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('CUSTOMER')}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        role === 'CUSTOMER'
                          ? 'border-violet-600 bg-violet-50/60 ring-2 ring-violet-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <p className="font-bold text-slate-900 text-sm">Khách hàng 📸</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Đặt lịch chụp ảnh tiện lợi</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('PHOTOGRAPHER')}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        role === 'PHOTOGRAPHER'
                          ? 'border-violet-600 bg-violet-50/60 ring-2 ring-violet-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <p className="font-bold text-slate-900 text-sm">Thợ chụp ảnh 💼</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Nhận đơn & Tăng thu nhập</p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Họ và tên <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      required
                      placeholder="Nguyễn Văn A"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10 h-11 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Email <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        required
                        type="email"
                        placeholder="email@example.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          if (emailError) setEmailError('')
                        }}
                        className={`pl-10 h-11 rounded-xl ${emailError ? 'border-rose-400 focus-visible:ring-rose-500' : ''}`}
                      />
                    </div>
                    {emailError && (
                      <p className="text-[11px] text-rose-600 font-medium mt-1">{emailError}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Số điện thoại <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        required
                        type="tel"
                        placeholder="0912 345 678"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value)
                          if (phoneError) setPhoneError('')
                        }}
                        className={`pl-10 h-11 rounded-xl ${phoneError ? 'border-rose-400 focus-visible:ring-rose-500' : ''}`}
                      />
                    </div>
                    {phoneError && (
                      <p className="text-[11px] text-rose-600 font-medium mt-1">{phoneError}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Mật khẩu <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      required
                      type="password"
                      placeholder="Tối thiểu 8 ký tự"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 h-11 rounded-xl"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
                    />
                    <span className="text-[11px] text-slate-600 leading-normal">
                      Tôi đồng ý với{' '}
                      <Link href="/terms" className="text-violet-600 hover:underline font-bold">
                        Điều khoản dịch vụ
                      </Link>{' '}
                      và{' '}
                      <Link href="/privacy" className="text-violet-600 hover:underline font-bold">
                        Chính sách bảo mật dữ liệu
                      </Link>{' '}
                      của FLASHY.
                    </span>
                  </label>
                </div>

                <Button
                  type="submit"
                  disabled={loading || !agreeTerms}
                  className="w-full h-11 bg-brand hover:opacity-90 rounded-xl font-bold text-sm shadow-md mt-2"
                >
                  {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </form>
            )}

            <div className="mt-6 pt-6 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                Đã có tài khoản?{' '}
                <Link href="/login" className="font-bold text-violet-600 hover:underline">
                  Đăng nhập
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-violet-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  )
}

