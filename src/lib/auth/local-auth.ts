export type UserRole = 'CUSTOMER' | 'PHOTOGRAPHER'

export interface RegisteredUserRecord {
  id: string
  email: string
  full_name: string
  phone: string
  normalized_phone: string
  role: UserRole
  password_hash: string
  created_at: string
  coins: number
  is_verified?: boolean
  kyc_status?: 'PENDING' | 'VERIFIED' | 'REJECTED'
}

const REGISTERED_USERS_KEY = 'flashy_registered_users'
const CURRENT_USER_KEY = 'flashy_current_user'

export function isEmailIdentifier(value: string): boolean {
  return value.trim().includes('@')
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * Normalize Vietnamese phone numbers to a canonical 0xxxxxxxxx format
 * by removing separators and converting +84 / 84 prefixes.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '')
  if (digits.startsWith('+84') && digits.length >= 11) {
    return `0${digits.slice(3)}`
  }
  if (digits.startsWith('84') && digits.length >= 10) {
    return `0${digits.slice(2)}`
  }
  return digits.replace(/\+/g, '')
}

export async function hashPassword(password: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(`flashy_v1:${password}`)
      const digest = await window.crypto.subtle.digest('SHA-256', encoded)
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    } catch {
      // Fallback below if subtle crypto is unavailable
    }
  }

  let hash = 2166136261
  const input = `flashy_v1:${password}`
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`
}

function readRegisteredUsersMap(): Record<string, RegisteredUserRecord> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(REGISTERED_USERS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function findRegisteredUserByIdentifier(identifier: string): RegisteredUserRecord | null {
  const trimmed = identifier.trim()
  if (!trimmed) return null

  const usersMap = readRegisteredUsersMap()
  const users = Object.values(usersMap)

  if (isEmailIdentifier(trimmed)) {
    const targetEmail = normalizeEmail(trimmed)
    return (
      usersMap[targetEmail] ||
      users.find((u) => u?.email && normalizeEmail(u.email) === targetEmail) ||
      null
    )
  }

  const targetPhone = normalizePhone(trimmed)
  if (!targetPhone || targetPhone.length < 9) return null

  return (
    users.find((u) => {
      const storedPhone = u?.normalized_phone || (u?.phone ? normalizePhone(u.phone) : '')
      return storedPhone === targetPhone
    }) || null
  )
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const VN_PHONE_REGEX = /^(0\d{9,10}|\+84\d{9,10})$/

export function validateEmailFormat(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return 'Vui lòng nhập email'
  if (!EMAIL_REGEX.test(trimmed)) return 'Email không đúng định dạng'
  return null
}

export function validatePhoneFormat(phone: string): string | null {
  const compact = phone.replace(/\s+/g, '')
  if (!compact) return 'Vui lòng nhập số điện thoại'
  if (!VN_PHONE_REGEX.test(compact)) return 'Số điện thoại không hợp lệ'
  return null
}

export async function registerLocalUser(params: {
  fullName: string
  email: string
  phone: string
  password: string
  role: UserRole
}): Promise<{ ok: true; user: RegisteredUserRecord } | { ok: false; error: string }> {
  const emailErr = validateEmailFormat(params.email)
  if (emailErr) return { ok: false, error: emailErr }

  const phoneErr = validatePhoneFormat(params.phone)
  if (phoneErr) return { ok: false, error: phoneErr }

  const normalizedEmail = normalizeEmail(params.email)
  const normalizedPhone = normalizePhone(params.phone)
  const safeRole: UserRole = params.role === 'PHOTOGRAPHER' ? 'PHOTOGRAPHER' : 'CUSTOMER'

  if (!params.fullName.trim()) {
    return { ok: false, error: 'Vui lòng nhập họ và tên' }
  }
  if (params.password.length < 8) {
    return { ok: false, error: 'Mật khẩu phải có ít nhất 8 ký tự' }
  }

  const usersMap = readRegisteredUsersMap()
  const duplicateEmail =
    Boolean(usersMap[normalizedEmail]) ||
    Object.values(usersMap).some((u) => u?.email && normalizeEmail(u.email) === normalizedEmail)
  if (duplicateEmail) {
    return { ok: false, error: 'Email này đã được đăng ký. Vui lòng đăng nhập.' }
  }

  const duplicatePhone = Object.values(usersMap).some((u) => {
    const stored = u?.normalized_phone || (u?.phone ? normalizePhone(u.phone) : '')
    return stored && stored === normalizedPhone
  })
  if (duplicatePhone) {
    return { ok: false, error: 'Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.' }
  }

  const password_hash = await hashPassword(params.password)
  const user: RegisteredUserRecord = {
    id: `u-${Date.now()}`,
    email: normalizedEmail,
    full_name: params.fullName.trim(),
    phone: params.phone.trim(),
    normalized_phone: normalizedPhone,
    role: safeRole,
    password_hash,
    created_at: new Date().toISOString(),
    coins: 0,
    is_verified: false,
    kyc_status: 'PENDING',
  }

  try {
    usersMap[normalizedEmail] = user
    localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(usersMap))
    if (!localStorage.getItem(`flashy_bookings_${normalizedEmail}`)) {
      localStorage.setItem(`flashy_bookings_${normalizedEmail}`, JSON.stringify([]))
    }
  } catch {
    return { ok: false, error: 'Không thể lưu thông tin tài khoản trên trình duyệt' }
  }

  return { ok: true, user }
}

export async function verifyLocalUserCredentials(
  identifier: string,
  password: string
): Promise<{ ok: true; user: RegisteredUserRecord } | { ok: false; error: string }> {
  const invalidMsg = 'Tài khoản chưa được đăng ký hoặc mật khẩu không đúng'
  if (!identifier.trim() || !password) {
    return { ok: false, error: invalidMsg }
  }

  const user = findRegisteredUserByIdentifier(identifier)
  if (!user || !user.password_hash) {
    return { ok: false, error: invalidMsg }
  }

  // Strictly block client-side privilege escalation to ADMIN
  if ((user.role as string) === 'ADMIN') {
    return { ok: false, error: invalidMsg }
  }

  const inputHash = await hashPassword(password)
  if (inputHash !== user.password_hash) {
    return { ok: false, error: invalidMsg }
  }

  return { ok: true, user }
}

export function clearClientSession(): void {
  if (typeof document !== 'undefined') {
    document.cookie = 'flashy_role=; path=/; max-age=0'
    document.cookie = 'flashy_email=; path=/; max-age=0'
    document.cookie = 'flashy_name=; path=/; max-age=0'
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(CURRENT_USER_KEY)
    } catch {}
  }
}

export function persistClientSession(user: {
  id: string
  email: string
  full_name: string
  phone?: string
  role: 'CUSTOMER' | 'PHOTOGRAPHER' | 'ADMIN'
  is_verified?: boolean
  kyc_status?: 'PENDING' | 'VERIFIED' | 'REJECTED'
  coins?: number
}): void {
  if (typeof document !== 'undefined') {
    document.cookie = `flashy_role=${user.role}; path=/; max-age=604800; SameSite=Lax`
    document.cookie = `flashy_email=${encodeURIComponent(user.email)}; path=/; max-age=604800; SameSite=Lax`
    document.cookie = `flashy_name=${encodeURIComponent(user.full_name)}; path=/; max-age=604800; SameSite=Lax`
  }
  if (typeof window !== 'undefined') {
    try {
      const usersMap = readRegisteredUsersMap()
      const storedRecord = usersMap[normalizeEmail(user.email)]
      const resolvedCoins = typeof user.coins === 'number' ? user.coins : (storedRecord?.coins ?? 0)
      const isVerified = user.is_verified ?? storedRecord?.is_verified ?? false
      const kycStatus = user.kyc_status ?? storedRecord?.kyc_status ?? (isVerified ? 'VERIFIED' : 'PENDING')

      localStorage.setItem(
        CURRENT_USER_KEY,
        JSON.stringify({
          id: storedRecord?.id || user.id,
          email: user.email,
          full_name: user.full_name,
          phone: user.phone || storedRecord?.phone || '',
          role: user.role,
          is_verified: isVerified,
          kyc_status: kycStatus,
          coins: resolvedCoins,
        })
      )
      localStorage.setItem('flashy_user_coins', String(resolvedCoins))
    } catch {}
  }
}
