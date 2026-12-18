import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// Hidden backend-only seeded Admin account (never exposed to client UI)
const SEEDED_ADMIN = {
  username: (process.env.FLASHY_ADMIN_USERNAME || 'admin').trim().toLowerCase(),
  email: (process.env.FLASHY_ADMIN_EMAIL || 'admin').trim().toLowerCase(),
  password: process.env.FLASHY_ADMIN_PASSWORD || 'admin@123',
  name: 'Ban Quản Trị Flashy',
}

function normalizePhoneServer(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '')
  if (digits.startsWith('+84') && digits.length >= 11) {
    return `0${digits.slice(3)}`
  }
  if (digits.startsWith('84') && digits.length >= 10) {
    return `0${digits.slice(2)}`
  }
  return digits.replace(/\+/g, '')
}

function getRedirectPath(role: 'CUSTOMER' | 'PHOTOGRAPHER' | 'ADMIN', isNewPhotographer = false): string {
  if (role === 'ADMIN') return '/admin'
  if (role === 'PHOTOGRAPHER') return isNewPhotographer ? '/photographer/onboarding' : '/photographer/dashboard'
  return '/customer/dashboard'
}

function attachSessionCookies(
  response: NextResponse,
  session: { role: 'CUSTOMER' | 'PHOTOGRAPHER' | 'ADMIN'; email: string; name: string }
) {
  const cookieOpts = {
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    sameSite: 'lax' as const,
  }
  response.cookies.set('flashy_role', session.role, cookieOpts)
  response.cookies.set('flashy_email', session.email, cookieOpts)
  response.cookies.set('flashy_name', encodeURIComponent(session.name), cookieOpts)
  return response
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const mode = body.mode || 'credentials'

    // Mode 1: Establishing cookie session after local registration or verified local non-admin login
    if (mode === 'session') {
      const requestedRole = String(body.role || 'CUSTOMER').toUpperCase()
      if (requestedRole !== 'CUSTOMER' && requestedRole !== 'PHOTOGRAPHER') {
        return NextResponse.json(
          { success: false, error: 'Không có quyền khởi tạo phiên quản trị theo cách này' },
          { status: 403 }
        )
      }

      const email = String(body.email || '').trim().toLowerCase()
      if (!email || email === SEEDED_ADMIN.email) {
        return NextResponse.json(
          { success: false, error: 'Email tài khoản không hợp lệ' },
          { status: 400 }
        )
      }

      const name = String(body.fullName || body.name || email.split('@')[0]).trim()
      const redirectTo = getRedirectPath(requestedRole, Boolean(body.isNewUser))
      const response = NextResponse.json({
        success: true,
        role: requestedRole,
        email,
        name,
        redirectTo,
      })
      return attachSessionCookies(response, { role: requestedRole, email, name })
    }

    // Mode 2: Credential authentication (identifier = email or phone + password)
    const identifier = String(body.identifier || '').trim()
    const password = String(body.password || '')

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Vui lòng nhập đầy đủ thông tin đăng nhập' },
        { status: 400 }
      )
    }

    const isEmail = identifier.includes('@')
    const normalizedIdentifier = identifier.toLowerCase()
    const normalizedEmail = isEmail ? normalizedIdentifier : ''

    // 1. Check hidden backend-seeded Admin account first
    const matchesAdminIdentifier =
      normalizedIdentifier === SEEDED_ADMIN.username ||
      (isEmail && normalizedEmail === SEEDED_ADMIN.email)

    if (matchesAdminIdentifier) {
      if (password !== SEEDED_ADMIN.password) {
        return NextResponse.json(
          {
            success: false,
            error: 'Tài khoản chưa được đăng ký hoặc mật khẩu không đúng',
            allowLocalFallback: false,
          },
          { status: 401 }
        )
      }

      const response = NextResponse.json({
        success: true,
        role: 'ADMIN',
        email: SEEDED_ADMIN.email,
        name: SEEDED_ADMIN.name,
        redirectTo: '/admin',
      })
      return attachSessionCookies(response, {
        role: 'ADMIN',
        email: SEEDED_ADMIN.email,
        name: SEEDED_ADMIN.name,
      })
    }

    // 2. Try Supabase authentication when configured and identifier is an email
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    if (
      isEmail &&
      supabaseUrl &&
      supabaseKey &&
      !supabaseUrl.includes('placeholder') &&
      !supabaseKey.includes('placeholder')
    ) {
      try {
        const pendingCookies: Array<{ name: string; value: string; options: any }> = []
        const supabase = createServerClient(supabaseUrl, supabaseKey, {
          cookies: {
            getAll() {
              return request.cookies.getAll()
            },
            setAll(cookiesToSet: Array<{ name: string; value: string; options: any }>) {
              cookiesToSet.forEach((c) => pendingCookies.push(c))
            },
          },
        })

        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })

        if (!error && data.user) {
          let role: 'CUSTOMER' | 'PHOTOGRAPHER' | 'ADMIN' = 'CUSTOMER'
          let fullName = (data.user.user_metadata?.full_name as string) || normalizedEmail.split('@')[0]

          try {
            const { data: profile } = await supabase
              .from('profiles')
              .select('role, full_name')
              .eq('id', data.user.id)
              .single()

            if (profile?.role === 'ADMIN' || profile?.role === 'PHOTOGRAPHER' || profile?.role === 'CUSTOMER') {
              role = profile.role
            }
            if (profile?.full_name) {
              fullName = profile.full_name
            }
          } catch {}

          const redirectTo = getRedirectPath(role)
          const response = NextResponse.json({
            success: true,
            role,
            email: data.user.email || normalizedEmail,
            name: fullName,
            redirectTo,
          })
          pendingCookies.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
          return attachSessionCookies(response, {
            role,
            email: data.user.email || normalizedEmail,
            name: fullName,
          })
        }
      } catch {
        // Fall through to local registered user check
      }
    }

    // 3. Not matched on server — tell client it may verify against local registered users
    return NextResponse.json(
      {
        success: false,
        error: 'Tài khoản chưa được đăng ký hoặc mật khẩu không đúng',
        allowLocalFallback: true,
      },
      { status: 401 }
    )
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Lỗi xử lý đăng nhập' },
      { status: 400 }
    )
  }
}
