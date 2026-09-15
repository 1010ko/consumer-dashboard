import type { FaqReply } from '~/generated/api/consumer_bff.pb'

export function useFaqApi() {
  const { get } = useApi()

  function getFaq(category = '') {
    return get<FaqReply>('/v1/consumer/customer-service/faq', category ? { category } : undefined)
  }

  return { getFaq }
}
