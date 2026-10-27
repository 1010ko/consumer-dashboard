import type {
  SubmitBusinessApplicationRequest,
  SubmitBusinessApplicationReply,
} from '~/generated/api/consumer_store.pb'

/**
 * 商务合作相关 API
 */
export function useBusinessApi() {
  const { post } = useApi()

  /**
   * 提交商务合作报名
   * 无需登录，按当前请求的商城归属写入商户端商务列表，状态为 pending（待洽谈）
   */
  function submitBusinessApplication(payload: SubmitBusinessApplicationRequest) {
    return post<SubmitBusinessApplicationReply>('/v1/consumer/business-applications', payload)
  }

  return {
    submitBusinessApplication,
  }
}
