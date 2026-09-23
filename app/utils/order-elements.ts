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

export function elementDisplayValue(value: unknown): string {
  if (value !== null && typeof value === 'object') return JSON.stringify(value)
  return String(value)
}
