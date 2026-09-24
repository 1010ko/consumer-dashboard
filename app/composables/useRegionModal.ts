/**
 * 全局地区与语言选择弹窗控制器
 */
export function useRegionModal() {
  const showRegionModal = useState<boolean>('global-show-region-modal', () => false)

  function openRegionModal() {
    showRegionModal.value = true
  }

  function closeRegionModal() {
    showRegionModal.value = false
  }

  return {
    showRegionModal,
    openRegionModal,
    closeRegionModal,
  }
}
