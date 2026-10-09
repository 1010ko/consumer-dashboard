const STORE_PREFIX_RE = /^\/s\/([^/]+)(?=\/|$)/
const STORE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type StoreContextErrorState = 'unbound' | 'unavailable' | 'conflict' | 'error'

export function normalizeHost(input: string, protocol = 'https:'): string {
  const value = input.trim()
  if (!value || /[\r\n,]/.test(value) || value.includes('*')) return ''

  try {
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value)
    const url = new URL(hasScheme ? value : `${protocol}//${value}`)
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return ''

    const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
    if (!hostname) return ''
    return url.port ? `${hostname}:${url.port}` : hostname
  } catch {
    return ''
  }
}

export function storeSlugFromPath(path: string): string {
  const pathname = path.split(/[?#]/, 1)[0] || '/'
  const match = pathname.match(STORE_PREFIX_RE)
  if (!match) return ''

  try {
    const slug = decodeURIComponent(match[1] || '').toLowerCase()
    return STORE_SLUG_RE.test(slug) ? slug : ''
  } catch {
    return ''
  }
}

export function hasStorePrefix(path: string): boolean {
  const pathname = path.split(/[?#]/, 1)[0] || '/'
  return pathname === '/s' || pathname.startsWith('/s/')
}

export function stripStorePrefix(path: string): string {
  const suffixIndex = path.search(/[?#]/)
  const pathname = suffixIndex >= 0 ? path.slice(0, suffixIndex) : path
  const suffix = suffixIndex >= 0 ? path.slice(suffixIndex) : ''
  const match = pathname.match(STORE_PREFIX_RE)
  if (!match) return path || '/'
  const rest = pathname.slice(match[0].length)
  return `${rest.startsWith('/') ? rest : `/${rest}`}${suffix}`
}

export function withStorePrefix(path: string, storeSlug: string): string {
  if (!storeSlug || /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(path)) return path
  if (storeSlugFromPath(path)) return path

  const normalized = path
    ? path.startsWith('/') ? path : `/${path}`
    : '/'
  return `/s/${encodeURIComponent(storeSlug)}${normalized === '/' ? '' : normalized}`
}

export function storeContextKey(host: string, storeSlug = '', protocol = 'https:'): string {
  return `${normalizeHost(host, protocol) || 'invalid-host'}|${storeSlug || '-'}`
}

export function storeContextQuery(storeSlug: string): { slug: string } | undefined {
  return storeSlug ? { slug: storeSlug } : undefined
}

export function classifyStoreContextError(
  reason: string,
  hasPathSlug: boolean,
): StoreContextErrorState {
  if (reason === 'STORE_CONTEXT_CONFLICT') return 'conflict'
  if (reason === 'STORE_SLUG_DEBUG_DISABLED') return 'unavailable'
  if (reason === 'STORE_NOT_BOUND') return hasPathSlug ? 'unavailable' : 'unbound'
  return 'error'
}

export function storeProductIdOf(value: { productId?: string; storeProductId?: string } | null | undefined): string {
  return value?.storeProductId || value?.productId || ''
}

export function storeSkuIdOf(value: { skuId?: string; storeSkuId?: string } | null | undefined): string {
  return value?.storeSkuId || value?.skuId || ''
}
