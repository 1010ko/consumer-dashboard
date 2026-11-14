import type {
  StoreContext,
  StoreContextResolution,
  StoreContextState,
  StoreEntryMode,
} from '~/types/store'
import {
  classifyStoreContextError,
  normalizeHost,
  hasStorePrefix,
  storeContextKey,
  storeContextQuery,
  storeSlugFromPath,
  stripStorePrefix,
  withStorePrefix,
} from '~/utils/store-context'

function stringValue(...values: unknown[]): string {
  return values.find(value => typeof value === 'string' && value.trim()) as string || ''
}

function stringMap(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  )
}

function normalizeStoreContextResponse(payload: any): StoreContext | null {
  const raw = payload?.storeContext ?? payload?.store_context ?? payload?.store ?? payload
  if (!raw || typeof raw !== 'object') return null

  const storeId = stringValue(raw.storeId, raw.store_id, raw.id)
  const storeSlug = stringValue(raw.storeSlug, raw.store_slug, raw.slug).toLowerCase()
  const status = stringValue(raw.status).toLowerCase()
  if (!storeId || !storeSlug || !status) return null

  const branding = raw.branding && typeof raw.branding === 'object' ? raw.branding : {}
  const context: StoreContext = {
    storeId,
    storeSlug,
    canonicalBaseUrl: stringValue(raw.canonicalBaseUrl, raw.canonical_base_url),
    merchantDisplayName: stringValue(raw.merchantDisplayName, raw.merchant_display_name),
    displayHost: stringValue(raw.displayHost, raw.display_host),
    storeNo: stringValue(raw.storeNo, raw.store_no),
    storeName: stringValue(raw.storeName, raw.store_name, raw.displayHost, raw.display_host, raw.storeNo, raw.store_no),
    branding: {
      logoUrl: stringValue(
        branding.logoUrl,
        branding.logo_url,
        branding.logo,
        raw.logoUrl,
        raw.logo_url,
      ),
      primaryColor: stringValue(branding.primaryColor, branding.primary_color),
    },
    languages: Array.isArray(raw.languages)
      ? raw.languages.filter((value: unknown): value is string => typeof value === 'string')
      : Array.isArray(raw.enabledLanguages)
        ? raw.enabledLanguages.filter((value: unknown): value is string => typeof value === 'string')
        : [],
    defaultLanguage: stringValue(raw.defaultLanguage, raw.default_language),
    defaultCountry: stringValue(raw.defaultCountry, raw.default_country),
    customerServiceEmail: stringValue(
      raw.customerServiceEmail,
      raw.customer_service_email,
      raw.customerService?.email,
      raw.customer_service?.email,
    ),
    customerServiceUrl: stringValue(
      raw.customerServiceUrl,
      raw.customer_service_url,
      raw.customerService?.url,
      raw.customer_service?.url,
    ),
    customerServiceHours: stringValue(raw.customerServiceHours, raw.customer_service_hours),
    socialLinks: stringMap(raw.socialLinks ?? raw.social_links),
    templateId: stringValue(raw.templateId, raw.template_id) || 'default',
    status,
  }

  return context
}

export function useStoreContext() {
  const api = useApi()
  const resolution = useState<StoreContextResolution>('store-context', () => ({
    state: 'loading',
    context: null,
    entryMode: null,
    reason: '',
    key: '',
  }))

  const state = computed(() => resolution.value.state)
  const store = computed(() => resolution.value.context)
  const entryMode = computed(() => resolution.value.entryMode)
  const reason = computed(() => resolution.value.reason)
  const isReady = computed(() => state.value === 'ready' && !!store.value)
  const storeName = computed(() => {
    const context = store.value
    if (!context) return ''
    return context.storeName || context.displayHost || context.storeNo || ''
  })
  const currentSlug = computed(() => store.value?.storeSlug || '')

  function requestLocation() {
    const url = useRequestURL()
    const rawHost = import.meta.server
      ? useRequestHeaders(['host']).host || url.host
      : window.location.host
    return {
      host: normalizeHost(rawHost, url.protocol),
      protocol: url.protocol,
    }
  }

  async function resolve(path = useRoute().path, force = false) {
    const slug = storeSlugFromPath(path)
    const invalidPathSlug = hasStorePrefix(path) && !slug
    const { host, protocol } = requestLocation()
    // 仅开发环境：?template=<id> 临时覆盖商城模板，用于预览未上线的模板；只在解析上下文时读一次，站内跳转保持
    const previewTemplate = import.meta.dev ? useRequestURL().searchParams.get('template') : null
    const key = storeContextKey(host, slug, protocol)
    if (!force && resolution.value.key === key && resolution.value.state !== 'loading') {
      return resolution.value
    }

    resolution.value = {
      state: 'loading',
      context: null,
      entryMode: slug ? 'path' : 'host',
      reason: '',
      key,
    }

    if (!host) {
      resolution.value = {
        ...resolution.value,
        state: 'error',
        reason: 'INVALID_STORE_HOST',
      }
      return resolution.value
    }
    if (invalidPathSlug) {
      resolution.value = {
        ...resolution.value,
        state: 'unavailable',
        reason: 'INVALID_STORE_SLUG',
      }
      return resolution.value
    }

    try {
      const payload = await api.get<any>(
        '/v1/consumer/store-context',
        storeContextQuery(slug),
      )
      const context = normalizeStoreContextResponse(payload)
      if (!context) {
        resolution.value = {
          ...resolution.value,
          state: 'error',
          reason: 'STORE_CONTEXT_INVALID_RESPONSE',
        }
        return resolution.value
      }
      if (context.status !== 'published') {
        resolution.value = {
          ...resolution.value,
          state: 'unavailable',
          reason: 'STORE_NOT_BOUND',
        }
        return resolution.value
      }
      if (slug && context.storeSlug !== slug) {
        resolution.value = {
          ...resolution.value,
          state: 'conflict',
          reason: 'STORE_CONTEXT_CONFLICT',
        }
        return resolution.value
      }
      if (previewTemplate) context.templateId = previewTemplate

      resolution.value = {
        state: 'ready',
        context,
        entryMode: slug ? 'path' : 'host',
        reason: '',
        key,
      }
    } catch (error: any) {
      const errorReason = String(error?.reason || '')
      resolution.value = {
        ...resolution.value,
        state: classifyStoreContextError(errorReason, !!slug),
        reason: errorReason,
      }
    }

    return resolution.value
  }

  function requireStore(): StoreContext {
    if (!resolution.value.context || resolution.value.state !== 'ready') {
      const error = new Error('STORE_CONTEXT_REQUIRED') as Error & { reason: string }
      error.reason = 'STORE_CONTEXT_REQUIRED'
      throw error
    }
    return resolution.value.context
  }

  function apiPath(suffix = ''): string {
    const slug = encodeURIComponent(requireStore().storeSlug)
    const normalizedSuffix = suffix && !suffix.startsWith('/') ? `/${suffix}` : suffix
    return `/v1/consumer/stores/${slug}${normalizedSuffix}`
  }

  function path(target: string): string {
    const context = resolution.value.context
    return context && resolution.value.entryMode === 'path'
      ? withStorePrefix(stripStorePrefix(target), context.storeSlug)
      : stripStorePrefix(target)
  }

  function contextKey(currency: string): string {
    return `${requireStore().storeId}:${currency.toUpperCase()}`
  }

  return {
    resolution,
    state,
    store,
    storeName,
    currentSlug,
    entryMode,
    reason,
    isReady,
    resolve,
    requireStore,
    apiPath,
    path,
    contextKey,
  }
}
