interface ProductImageCacheEntry {
  expiresAt: number
  url: string
}

const CACHE_TTL_MS = 30 * 60 * 1000
const SIGNATURE_EXPIRY_SAFETY_MS = 60 * 1000

function cacheExpiry(url: string) {
  try {
    const keyTime = new URL(url, 'http://localhost').searchParams.get('q-key-time')
    const signedExpiry = Number(keyTime?.split(';')[1]) * 1000
    return Math.min(
      Date.now() + CACHE_TTL_MS,
      Number.isFinite(signedExpiry) && signedExpiry > 0
        ? signedExpiry - SIGNATURE_EXPIRY_SAFETY_MS
        : Number.POSITIVE_INFINITY,
    )
  } catch {
    return Date.now() + CACHE_TTL_MS
  }
}

export function useProductImageCache() {
  const entries = useState<Record<string, ProductImageCacheEntry>>(
    'product-image-cache',
    () => ({}),
  )

  function get(productId: string) {
    const entry = entries.value[productId]
    return entry && entry.expiresAt > Date.now() ? entry.url : ''
  }

  function remember(productId: string, url?: string) {
    if (!productId || !url || get(productId)) return
    entries.value[productId] = { url, expiresAt: cacheExpiry(url) }
  }

  return { get, remember }
}
