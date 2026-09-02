/**
 * Sidebar state shared by header / sidebar / mobile nav.
 * `collapsed` is persisted in a cookie so SSR renders the right width.
 */
export function useSidebar() {
  const collapsedCookie = useCookie<boolean>('sidebar_collapsed', { maxAge: 60 * 60 * 24 * 365, path: '/' })
  const collapsed = useState<boolean>('sidebar-collapsed', () => collapsedCookie.value === true)
  const mobileOpen = useState<boolean>('sidebar-mobile-open', () => false)
  const supportOpen = useState<boolean>('support-modal-open', () => false)

  function toggleCollapsed() {
    collapsed.value = !collapsed.value
    collapsedCookie.value = collapsed.value
  }

  function openMobile() { mobileOpen.value = true }
  function closeMobile() { mobileOpen.value = false }

  return { collapsed, mobileOpen, supportOpen, toggleCollapsed, openMobile, closeMobile }
}
