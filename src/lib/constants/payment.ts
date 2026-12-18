export const VIETQR_BANK_CONFIG = {
  BANK_ID: 'SHB',
  BANK_NAME: 'Ngân hàng SHB',
  ACCOUNT_NO: '0392552248',
  ACCOUNT_NAME: 'PHAM VAN KHANG',
} as const

export function buildVietQrUrl(params: { amount: number; addInfo: string }): string {
  const { BANK_ID, ACCOUNT_NO, ACCOUNT_NAME } = VIETQR_BANK_CONFIG
  const amount = Math.max(0, Math.round(params.amount))
  const addInfo = encodeURIComponent(params.addInfo.trim())
  const accountName = encodeURIComponent(ACCOUNT_NAME)
  return `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-compact2.png?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`
}
