import type {
  LoginRequest,
  LoginReply,
  RegisterRequest,
  RegisterReply,
  SendSmsCodeRequest,
  SendSmsCodeReply,
  SendEmailCodeRequest,
  SendEmailCodeReply,
  GetMeRequest,
  MeReply,
  GetProfileRequest,
  ProfileReply,
} from '~/generated/api/consumer_bff.pb'

/**
 * 认证相关 API 封装
 *
 * 对接接口：
 *   POST /v1/consumer/auth/login       (public)
 *   POST /v1/consumer/auth/register    (public)
 *   POST /v1/consumer/auth/sms-code    (public) - 支付场景短信码
 *   POST /v1/consumer/auth/email-code  (public) - 注册场景邮箱验证码
 *   GET  /v1/consumer/auth/me          (authenticated)
 */
export function useAuthApi() {
  const { post, get } = useApi()

  /**
   * 账号密码登录
   * rpc Login (LoginRequest) returns (LoginReply)
   */
  function login(payload: LoginRequest): Promise<LoginReply> {
    return post<LoginReply>('/v1/consumer/auth/login', payload)
  }

  /**
   * 邮箱注册
   * rpc Register (RegisterRequest) returns (RegisterReply)
   */
  function register(payload: RegisterRequest): Promise<RegisterReply> {
    return post<RegisterReply>('/v1/consumer/auth/register', payload)
  }

  /**
   * 发送短信验证码（支付场景）
   * rpc SendSmsCode (SendSmsCodeRequest) returns (SendSmsCodeReply)
   * @param scene  'payment'
   */
  function sendSmsCode(payload: SendSmsCodeRequest): Promise<SendSmsCodeReply> {
    return post<SendSmsCodeReply>('/v1/consumer/auth/sms-code', payload)
  }

  /**
   * 发送邮箱验证码（注册场景）
   * rpc SendEmailCode (SendEmailCodeRequest) returns (SendEmailCodeReply)
   * @param scene  'register'
   */
  function sendEmailCode(payload: SendEmailCodeRequest): Promise<SendEmailCodeReply> {
    return post<SendEmailCodeReply>('/v1/consumer/auth/email-code', payload)
  }

  /**
   * 获取当前登录用户信息（需要 Token）
   * rpc GetMe (GetMeRequest) returns (MeReply)
   */
  function getMe(_payload?: GetMeRequest): Promise<MeReply> {
    return get<MeReply>('/v1/consumer/auth/me')
  }

  /**
   * 获取个人中心聚合数据（需要 Token）
   * rpc GetProfile (GetProfileRequest) returns (ProfileReply)
   */
  function getProfile(_payload?: GetProfileRequest): Promise<ProfileReply> {
    return get<ProfileReply>('/v1/consumer/profile')
  }

  return { login, register, sendSmsCode, sendEmailCode, getMe, getProfile }
}
