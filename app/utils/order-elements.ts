export function pickOrderElements(
  fields: readonly { atomCode: string }[],
  valueFor: (atomCode: string) => string,
): Record<string, string> {
  const values: Record<string, string> = {}
  for (const { atomCode } of fields) {
    const value = valueFor(atomCode).trim()
    if (value) values[atomCode] = value
  }
  return values
}

export function visibleOrderElements(values: Record<string, unknown>): {
  elements: Record<string, unknown>
  legacyDefaultServer: boolean
} {
  const elements = { ...values }
  const legacyDefaultServer = Object.hasOwn(elements, 'account')
    && Object.hasOwn(elements, 'email')
    && elements.server === '亚服'
    && !Object.hasOwn(elements, 'SERVER')
  if (legacyDefaultServer) delete elements.server
  for (const key of ['account', 'email', 'server']) {
    if (Object.hasOwn(elements, key.toUpperCase())) delete elements[key]
  }
  for (const [key, value] of Object.entries(elements)) {
    if (value == null || value === '') delete elements[key]
  }
  return { elements, legacyDefaultServer }
}

export function elementDisplayValue(value: unknown): string {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const option = value as Record<string, unknown>
    if (typeof option.name === 'string' && option.name) return option.name
    if (typeof option.code === 'string' && option.code) return option.code
    return JSON.stringify(value)
  }
  return String(value)
}
