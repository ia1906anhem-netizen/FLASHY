'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Camera,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import {
  clearClientSession,
  persistClientSession,
  verifyLocalUserCredentials,
} from '@/lib/auth/local-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'

function resolveTargetRedirect(
  role: 'CUSTOMER' | 'PHOTOGRAPHER' | 'ADMIN',
  redirectParam: string | null,
  fallbackRedirect: string
): string {
  if (!redirectParam) return fallbackRedirect

  if (role === 'CUSTOMER' && (redirectParam.startsWith('/photographer/') || redirectParam === '/photographer' || redirectParam.startsWith('/admin'))) {
    return '/customer/dashboard'
  }
  if (role === 'PHOTOGRAPHER' && redirectParam.startsWith('/admin')) {
    return '/photographer/dashboard'
  }
  return redirectParam
}

function LoginFormContent() {
  const searchParams = useSearchParams()
  const redirectParam = searchParams.get('redirect')

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    const trimmedIdentifier = identifier.trim()
    if (!trimmedIdentifier || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ email hoặc số điện thoại và mật khẩu')
      return
    }

    setLoading(true)

    try {
      clearClientSession()

      // 1. Authenticate on backend (supports hidden seeded Admin and Supabase accounts)
      const serverRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: trimmedIdentifier,
          password,
        }),
      })

      const serverData = await serverRes.json().catch(() => null)

      if (serverRes.ok && serverData?.success) {
        const role = serverData.role as 'CUSTOMER' | 'PHOTOGRAPHER' | 'ADMIN'
        persistClientSession({
          id: serverData.email,
          email: serverData.email,
          full_name: serverData.name || serverData.email,
          role,
        })

        const target = resolveTargetRedirect(role, redirectParam, serverData.redirectTo || '/customer/dashboard')
        setSuccessMsg('Đăng nhập thành công! Đang chuyển hướng...')
        setTimeout(() => {
          window.location.href = target
        }, 400)
        return
      }

      // 2. If backend allows local registered-user fallback, verify email/phone + password hash
      if (serverData?.allowLocalFallback) {
        const localCheck = await verifyLocalUserCredentials(trimmedIdentifier, password)

        if (localCheck.ok) {
          const user = localCheck.user
          const sessionRes = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'session',
              email: user.email,
              fullName: user.full_name,
              role: user.role,
            }),
          })

          const sessionData = await sessionRes.json().catch(() => null)

          if (sessionRes.ok && sessionData?.success) {
            persistClientSession({
              id: user.id,
              email: user.email,
              full_name: user.full_name,
              phone: user.phone,
              role: user.role,
            })

            const defaultPath = user.role === 'PHOTOGRAPHER' ? '/photographer/dashboard' : '/customer/dashboard'
            const target = resolveTargetRedirect(user.role, redirectParam, sessionData.redirectTo || defaultPath)
            setSuccessMsg('Đăng nhập thành công! Đang chuyển hướng...')
            setTimeout(() => {
              window.location.href = target
            }, 400)
            return
          }
        }
      }

      setErrorMsg(serverData?.error || 'Tài khoản chưa được đăng ký hoặc mật khẩu không đúng')
      setLoading(false)
    } catch {
      setErrorMsg('Không thể kết nối máy chủ xác thực. Vui lòng thử lại.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 flex items-center justify-center shadow-sm">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black text-slate-900 tracking-tight">FLASHY</span>
          </Link>
          <h1 className="text-2xl font-black text-slate-900">Đăng Nhập Tài Khoản</h1>
          <p className="text-xs text-slate-600 mt-1 text-balance">
            Nhập email hoặc số điện thoại đã đăng ký để tiếp tục
          </p>
        </div>

        {/* Standard Login Card */}
        <Card className="rounded-3xl border-slate-200 shadow-xl bg-white p-6 md:p-8">
          <CardContent className="p-0">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-identifier" className="text-xs font-bold text-slate-700 block mb-1.5">
                  Email hoặc số điện thoại
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    id="login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="email@example.com hoặc 09xx xxx xxx"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="pl-10 h-11 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="text-xs font-bold text-slate-700">
                    Mật khẩu
                  </label>
                  <Link href="/forgot-password" className="text-xs text-rose-700 hover:underline font-semibold">
                    Quên mật khẩu?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-11 rounded-xl"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-sm shadow-md"
              >
                {loading ? 'Đang xác thực...' : 'Đăng nhập vào hệ thống'}
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </form>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-600">
                Chưa có tài khoản?{' '}
                <Link href="/register" className="font-bold text-rose-700 hover:underline">
                  Đăng ký ngay
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  )
}
