import type { StorePoliciesReply } from '~/generated/api/consumer_store.pb'

/**
 * 商城服务协议与隐私政策 API（公开读接口，免登录）
 *
 * 对接接口：
 *   GET /v1/consumer/stores/{slug}/policies
 */
export function useStorePolicyApi() {
  const { get } = useApi()
  const storeContext = useStoreContext()

  /**
   * 获取当前商城配置的服务协议与隐私政策
   * 未配置或文件地址解析失败时，对应 url 为空字符串
   */
  function getStorePolicies() {
    return get<StorePoliciesReply>(storeContext.apiPath('/policies'))
  }

  return {
    getStorePolicies,
  }
}

/**
 * 带有 Nuxt 响应式缓存的商城政策 Hook
 * 避免在弹窗多次打开或多个组件间重复触发接口调用
 */
export function useStorePolicies() {
  const { getStorePolicies } = useStorePolicyApi()
  const policies = useState<StorePoliciesReply>('store-policies', () => ({
    termsUrl: '',
    privacyUrl: '',
  }))
  const fetched = useState<boolean>('store-policies-fetched', () => false)
  const loading = ref(false)

  async function fetchPolicies(force = false) {
    if (fetched.value && !force) return
    loading.value = true
    try {
      const res = await getStorePolicies()
      if (res) {
        policies.value = {
          termsUrl: res.termsUrl || '',
          privacyUrl: res.privacyUrl || '',
        }
      }
      fetched.value = true
    } catch {
      // 接口失败保持空值，降级走站内客服中心协议页
    } finally {
      loading.value = false
    }
  }

  return {
    policies,
    loading,
    fetchPolicies,
  }
}
