/**
 * 移动端抽屉菜单与客服弹窗的开关状态（页头 / 抽屉 / 页脚共用）。
 */
export function useSidebar() {
  const mobileOpen = useState<boolean>('sidebar-mobile-open', () => false)
  const supportOpen = useState<boolean>('support-modal-open', () => false)

  function openMobile() { mobileOpen.value = true }
  function closeMobile() { mobileOpen.value = false }

  return { mobileOpen, supportOpen, openMobile, closeMobile }
}
