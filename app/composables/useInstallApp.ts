interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * PWA install state shared across the app.
 * Integrates @vite-pwa/nuxt client capabilities ($pwa) with fallback detection
 * for browsers/devices without programmatic install support (iOS, Firefox…).
 */
export function useInstallApp() {
  const nuxtApp = useNuxtApp()
  const pwa = nuxtApp.$pwa
  const deferred = useState<BeforeInstallPromptEvent | null>('pwa-deferred-prompt', () => null)
  const isStandalone = useState<boolean>('pwa-standalone', () => false)
  const platform = useState<'ios' | 'android' | 'desktop'>('pwa-platform', () => 'desktop')

  const canPrompt = computed(() => {
    if (pwa?.showInstallPrompt) return true
    return !!deferred.value
  })

  const installed = computed(() => {
    if (pwa?.isPWAInstalled) return true
    return isStandalone.value
  })

  function detect() {
    if (typeof window === 'undefined') return
    const ua = navigator.userAgent
    const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
    if (/iPhone|iPad|iPod/i.test(ua) || isIpadOs) platform.value = 'ios'
    else if (/Android/i.test(ua)) platform.value = 'android'
    else platform.value = 'desktop'

    isStandalone.value =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true
  }

  /** Call once (client plugin / layout) to start listening. */
  function listen() {
    if (typeof window === 'undefined') return
    detect()
    window.addEventListener('beforeinstallprompt', (e) => {
      if (!pwa?.showInstallPrompt) {
        e.preventDefault()
        deferred.value = e as BeforeInstallPromptEvent
      }
    })
    window.addEventListener('appinstalled', () => {
      isStandalone.value = true
      deferred.value = null
      if (pwa) {
        pwa.isPWAInstalled = true
      }
    })
  }

  /** Show the native install dialog. Resolves to true when accepted. */
  async function prompt(): Promise<boolean> {
    if (pwa?.showInstallPrompt) {
      const choice = await pwa.install()
      if (choice?.outcome === 'accepted') {
        isStandalone.value = true
        return true
      }
      return false
    }
    const ev = deferred.value
    if (!ev) return false
    await ev.prompt()
    const { outcome } = await ev.userChoice
    deferred.value = null
    if (outcome === 'accepted') {
      isStandalone.value = true
      return true
    }
    return false
  }

  return { canPrompt, installed, platform, listen, prompt, pwa }
}
