/** 权益展示态 → 徽标样式（文案在语言包 entitlement.status.<状态>）。 */
const STATUS_BADGE: Record<string, string> = {
  unused: 'badge--accent',
  in_use: 'badge--yellow',
  delivered: 'badge--green',
  delivery_failed: 'badge--red',
  expired: 'badge--neutral',
}

export function entitlementStatusBadge(status: string): string {
  return STATUS_BADGE[status] || 'badge--neutral'
}
