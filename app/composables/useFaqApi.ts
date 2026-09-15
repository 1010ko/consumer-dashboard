import type { FaqReply } from '~/generated/api/consumer_bff.pb'

export function useFaqApi() {
  const api = useApi()

  function getFaq(category = '') {
    return api<FaqReply>('/v1/consumer/customer-service/faq', {
      query: category ? { category } : undefined,
    })
  }

  return { getFaq }
}
