export type BusinessPartnerType = 'supplier' | 'agency' | 'enterprise'

/**
 * 商务合作报名弹窗控制器
 */
export function useBusinessModal() {
  const showBusinessModal = useState<boolean>('global-show-business-modal', () => false)
  const initialPartnerType = useState<BusinessPartnerType>('global-business-partner-type', () => 'supplier')

  function openBusinessModal(partnerType: BusinessPartnerType = 'supplier') {
    initialPartnerType.value = partnerType
    showBusinessModal.value = true
  }

  function closeBusinessModal() {
    showBusinessModal.value = false
  }

  return {
    showBusinessModal,
    initialPartnerType,
    openBusinessModal,
    closeBusinessModal,
  }
}
