interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * PWA install state shared across the app.
 * Captures Chrome's `beforeinstallprompt` so the Install page can trigger the
 * native dialog; falls back to manual instructions elsewhere (iOS, Firefox…).
 */
export function useInstallApp() {
  const deferred = useState<BeforeInstallPromptEvent | null>('pwa-deferred-prompt', () => null)
  const canPrompt = computed(() => !!deferred.value)
  const installed = useState<boolean>('pwa-installed', () => false)
  const platform = useState<'ios' | 'android' | 'desktop'>('pwa-platform', () => 'desktop')

  function detect() {
    if (typeof window === 'undefined') return
    const ua = navigator.userAgent
    const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
    if (/iPhone|iPad|iPod/i.test(ua) || isIpadOs) platform.value = 'ios'
    else if (/Android/i.test(ua)) platform.value = 'android'
    else platform.value = 'desktop'

    installed.value =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true
  }

  /** Call once (client plugin / layout) to start listening. */
  function listen() {
    if (typeof window === 'undefined') return
    detect()
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      deferred.value = e as BeforeInstallPromptEvent
    })
    window.addEventListener('appinstalled', () => {
      installed.value = true
      deferred.value = null
    })
  }

  /** Show the native install dialog. Resolves to true when accepted. */
  async function prompt(): Promise<boolean> {
    const ev = deferred.value
    if (!ev) return false
    await ev.prompt()
    const { outcome } = await ev.userChoice
    deferred.value = null
    return outcome === 'accepted'
  }

  return { canPrompt, installed, platform, listen, prompt }
}
