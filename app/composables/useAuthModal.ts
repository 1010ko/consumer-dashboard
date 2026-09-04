export type AuthTab = 'login' | 'register' | 'forgot'

/**
 * Global auth dialog state. Login / register never navigate away:
 * any page can call `openLogin()` and the dialog renders in place.
 * `redirect` is followed after a successful login (used by the auth middleware).
 */
export function useAuthModal() {
  const open = useState<boolean>('auth-modal-open', () => false)
  const tab = useState<AuthTab>('auth-modal-tab', () => 'login')
  const redirect = useState<string | null>('auth-modal-redirect', () => null)

  function show(nextTab: AuthTab, opts: { redirect?: string | null } = {}) {
    tab.value = nextTab
    redirect.value = sanitizeRedirect(opts.redirect)
    open.value = true
  }

  const openLogin = (opts?: { redirect?: string | null }) => show('login', opts)
  const openRegister = (opts?: { redirect?: string | null }) => show('register', opts)

  function close() {
    open.value = false
    redirect.value = null
  }

  return { open, tab, redirect, openLogin, openRegister, close }
}

/** Only allow same-origin absolute paths to avoid open redirects. */
export function sanitizeRedirect(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  return value
}
