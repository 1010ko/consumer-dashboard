export type AuthTab = 'login' | 'register' | 'forgot'

export interface EnterpriseRegistrationContext {
  activityPathKey?: string
  activityCode?: string
  grantToken?: string
}

/**
 * Global auth dialog state. Login / register never navigate away:
 * any page can call `openLogin()` and the dialog renders in place.
 * `redirect` is followed after a successful login (used by the auth middleware).
 */
export function useAuthModal() {
  const open = useState<boolean>('auth-modal-open', () => false)
  const tab = useState<AuthTab>('auth-modal-tab', () => 'login')
  const redirect = useState<string | null>('auth-modal-redirect', () => null)
  /** 注册后邮箱验证完回到的页面（见 utils/verify-return）；只有活动/领取/兑换页传 */
  const verifyReturn = useState<string | null>('auth-modal-verify-return', () => null)
  const enterpriseRegistration = useState<EnterpriseRegistrationContext | null>('auth-modal-enterprise-registration', () => null)

  type ShowOpts = { redirect?: string | null, verifyReturn?: string | null, registration?: EnterpriseRegistrationContext }

  function show(nextTab: AuthTab, opts: ShowOpts = {}) {
    tab.value = nextTab
    redirect.value = sanitizeRedirect(opts.redirect)
    verifyReturn.value = sanitizeRedirect(opts.verifyReturn)
    enterpriseRegistration.value = opts.registration ? { ...opts.registration } : null
    open.value = true
  }

  const openLogin = (opts?: ShowOpts) => show('login', opts)
  const openRegister = (opts?: ShowOpts) => show('register', opts)

  function close() {
    open.value = false
    redirect.value = null
    verifyReturn.value = null
    enterpriseRegistration.value = null
  }

  return { open, tab, redirect, verifyReturn, enterpriseRegistration, openLogin, openRegister, close }
}

/** Only allow same-origin absolute paths to avoid open redirects. */
export function sanitizeRedirect(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  return value
}
