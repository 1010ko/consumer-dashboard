import type { FaqReply } from '~/generated/api/consumer_bff.pb'

export interface StoreFaqItem {
  id: string
  category: string
  question: string
  answer: string
  source: 'platform' | 'store'
}

export function useFaqApi() {
  const { get } = useApi()
  const storeContext = useStoreContext()

  function getFaq(category = '') {
    return get<FaqReply>('/v1/consumer/customer-service/faq', category ? { category } : undefined)
  }

  function getStoreFaq() {
    return get<{ items?: StoreFaqItem[] }>(storeContext.apiPath('/faq'))
  }

  return { getFaq, getStoreFaq }
}
