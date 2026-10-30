export type PolicyDocType = 'terms' | 'privacy'

/**
 * 协议预览弹窗状态管理
 */
export function usePolicyModal() {
  const isOpen = useState<boolean>('policy-modal-open', () => false)
  const docType = useState<PolicyDocType>('policy-modal-type', () => 'terms')

  function openPolicyModal(type: PolicyDocType = 'terms') {
    docType.value = type
    isOpen.value = true
  }

  function closePolicyModal() {
    isOpen.value = false
  }

  return {
    isOpen,
    docType,
    openPolicyModal,
    closePolicyModal,
  }
}
