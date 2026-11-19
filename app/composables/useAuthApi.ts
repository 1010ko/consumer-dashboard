import type { EnterpriseRegistrationContext } from './useAuthModal'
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
  LogoutRequest,
  LogoutReply,
  ChangePasswordRequest,
  ChangePasswordReply,
  ForgotPasswordCodeRequest,
  ResetPasswordRequest,
  ResetPasswordReply,
  BindEmailRequest,
  BindEmailReply,
  BindPhoneRequest,
  BindPhoneReply,
  VerifyEmailRequest,
  VerifyEmailReply,
  ResendVerifyEmailRequest,
  SetConsumerPaymentPasswordRequest,
  ChangeConsumerPaymentPasswordRequest,
  UpdateSettingsRequest,
  SettingsReply,
  UpdateDeliveryInfoRequest,
  DeliveryInfoReply,
  ListReceivingAccountsReply,
  ReceivingAccountItem,
  CreateReceivingAccountRequest,
  CreateGuestSessionRequest,
  CreateGuestSessionReply,
  UpdateReceivingAccountRequest,
  SsoStartRequest,
  SsoStartReply,
  SsoCallbackRequest,
  SsoCallbackReply,
  SsoLogoutUrlReply,
} from '~/generated/v1/consumer_bff.pb'
import { GuestSourceChannel } from '~/generated/v1/consumer_bff.pb'
export type Empty = Record<string, never>

/**
 * 认证及用户账号 API 封装
 *
 * 对退接口：
 *   POST /v1/consumer/auth/login            (public)  账号密码登录
 *   POST /v1/consumer/auth/register         (public)  邮箱注册（发激活邮件，无验证码）
 *   POST /v1/consumer/auth/verify-email     (public)  点击激活链接后校验 token
 *   POST /v1/consumer/auth/resend-verify-email (public) 重发激活邮件
 *   POST /v1/consumer/auth/forgot-code      (public)  忘记密码第一步：发 forgot 邮件验证码
 *   POST /v1/consumer/auth/reset-password   (public)  忘记密码第二步：校验验证码 + 新密码
 *   POST /v1/consumer/auth/sms-code         (public)  发短信验证码
 *   POST /v1/consumer/auth/email-code       (public)  发邮件验证码（bind_email 等场景）
 *   GET  /v1/consumer/auth/me               (auth)    当前登录用户信息
 *   POST /v1/consumer/auth/logout           (auth)    登出
 *   PUT  /v1/consumer/auth/password         (auth)    登录态改密
 *   PUT  /v1/consumer/auth/email            (auth)    绑定/换绑邮箱
 *   PUT  /v1/consumer/auth/phone            (auth)    绑定/换绑手机
 *   POST /v1/consumer/profile/payment-password (auth)    首次设置支付密码
 *   PUT  /v1/consumer/profile/payment-password (auth)    修改支付密码
 *   GET  /v1/consumer/profile               (auth)    个人中心聚合
 */
export type ConsumerRegisterPayload = {
  email: string
  password: string
  nickname?: string
  agreementAccepted?: boolean
  inviteToken?: string
  adTouchId?: string
  refCode?: string
  deviceId?: string
} & EnterpriseRegistrationContext

export function useAuthApi() {
  const { post, get, put, del } = useApi()
  const ads = useAdTracking()
  const referral = useReferral()

  /**
   * 推断当前游客的来源渠道
   */
  function resolveGuestSourceChannel(): GuestSourceChannel {
    if (ads.currentTouchId()) return GuestSourceChannel.GUEST_SOURCE_CHANNEL_AD
    if (referral.currentCode()) return GuestSourceChannel.GUEST_SOURCE_CHANNEL_SHARE

    if (import.meta.client) {
      const ref = document.referrer?.toLowerCase() || ''
      if (ref) {
        if (/google\.|bing\.|baidu\.|sogou\.|yahoo\.|duckduckgo\./i.test(ref)) {
          return GuestSourceChannel.GUEST_SOURCE_CHANNEL_SEARCH
        }
        try {
          const refHost = new URL(ref).host
          if (refHost && refHost !== window.location.host) {
            return GuestSourceChannel.GUEST_SOURCE_CHANNEL_SHARE
          }
        } catch {}
      }
    }
    return GuestSourceChannel.GUEST_SOURCE_CHANNEL_DIRECT
  }

  /**
   * 获取当前商城的游客凭证（public，无需注册）
   * rpc CreateGuestSession (CreateGuestSessionRequest) returns (CreateGuestSessionReply)
   */
  function createGuestSession(payload?: Partial<CreateGuestSessionRequest>): Promise<CreateGuestSessionReply> {
    let currentPath = ''
    try {
      const route = useRoute()
      currentPath = route?.path || ''
    } catch {}
    if (!currentPath && import.meta.client) {
      currentPath = window.location.pathname || ''
    }
    const rawLanding = payload?.landingPath || currentPath || '/'
    const landingPath = rawLanding.replace(/[?#].*$/, '') || '/'

    const body: CreateGuestSessionRequest = {
      deviceFingerprint: payload?.deviceFingerprint || ads.visitorId() || '',
      sourceChannel: payload?.sourceChannel || resolveGuestSourceChannel(),
      landingPath,
    }
    return post<CreateGuestSessionReply>('/v1/consumer/auth/guest', body)
  }

  /**
   * 账号密码登录
   * rpc Login (LoginRequest) returns (LoginReply)
   */
  function login(payload: LoginRequest): Promise<LoginReply> {
    return post<LoginReply>('/v1/consumer/auth/login', payload)
  }

  /**
   * 邮箱注册（注册后发激活链接邮件，激活前不可登录）
   * rpc Register (RegisterRequest) returns (RegisterReply)
   */
  async function register(payload: ConsumerRegisterPayload): Promise<RegisterReply> {
    // 投放归因（M1）：带上本商城的首触点；注册成功后上报像素注册事件（eventID 与服务端回传一致）
    // 推荐（G1–G3）：带上 cookie 里的推广码与设备标识（复用 M1 访客 id，服务端哈希后用于邀请防刷）
    const body: RegisterRequest = {
      email: payload.email,
      password: payload.password,
      nickname: payload.nickname || '',
      agreementAccepted: Boolean(payload.agreementAccepted),
      inviteToken: payload.inviteToken || '',
      adTouchId: payload.adTouchId || ads.currentTouchId() || '',
      refCode: payload.refCode || referral.currentCode() || '',
      deviceId: payload.deviceId || ads.visitorId() || '',
      activityPathKey: payload.activityPathKey || '',
      activityCode: payload.activityCode || '',
      grantToken: payload.grantToken || '',
    }
    const reply = await post<RegisterReply>('/v1/consumer/auth/register', body)
    if (reply?.userId) ads.track('register', { eventId: `register_${reply.userId}` })
    return reply
  }

  /**
   * 点击注册激活链接后校验 token（public）
   * rpc VerifyEmail (VerifyEmailRequest) returns (VerifyEmailReply)
   */
  function verifyEmail(payload: VerifyEmailRequest): Promise<VerifyEmailReply> {
    return post<VerifyEmailReply>('/v1/consumer/auth/verify-email', payload)
  }

  /**
   * 重发注册激活邮件（public）
   * rpc ResendVerifyEmail (ResendVerifyEmailRequest) returns (SendEmailCodeReply)
   */
  function resendVerifyEmail(payload: ResendVerifyEmailRequest): Promise<SendEmailCodeReply> {
    return post<SendEmailCodeReply>('/v1/consumer/auth/resend-verify-email', payload)
  }

  /**
   * 忘记密码第一步：发 forgot 场景邮件验证码（public）
   * rpc ForgotPasswordCode (ForgotPasswordCodeRequest) returns (SendEmailCodeReply)
   */
  function forgotPasswordCode(payload: ForgotPasswordCodeRequest): Promise<SendEmailCodeReply> {
    return post<SendEmailCodeReply>('/v1/consumer/auth/forgot-code', payload)
  }

  /**
   * 忘记密码第二步：校验验证码 + 提交新密码（public）
   * rpc ResetPassword (ResetPasswordRequest) returns (ResetPasswordReply)
   */
  function resetPassword(payload: ResetPasswordRequest): Promise<ResetPasswordReply> {
    return post<ResetPasswordReply>('/v1/consumer/auth/reset-password', payload)
  }

  /**
   * 发送短信验证码
   * rpc SendSmsCode (SendSmsCodeRequest) returns (SendSmsCodeReply)
   */
  function sendSmsCode(payload: SendSmsCodeRequest): Promise<SendSmsCodeReply> {
    return post<SendSmsCodeReply>('/v1/consumer/auth/sms-code', payload)
  }

  /**
   * 发送邮件验证码（场景走白名单：bind_email 等）
   * rpc SendEmailCode (SendEmailCodeRequest) returns (SendEmailCodeReply)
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
   * 单点登录发起：返回账户中心授权地址（整页跳转）。商城没有可用账户中心时报 SSO_UNAVAILABLE，
   * 调用方改用本商城登录弹窗。注册上下文（投放触点 / 推广码 / 设备）与 register 同口径补齐。
   * rpc SsoStart (SsoStartRequest) returns (SsoStartReply)
   */
  function ssoStart(payload: Partial<SsoStartRequest>): Promise<SsoStartReply> {
    const body: SsoStartRequest = {
      returnTo: payload.returnTo || '/',
      prompt: payload.prompt || '',
      uiLocales: payload.uiLocales || '',
      adTouchId: payload.adTouchId || ads.currentTouchId() || '',
      refCode: payload.refCode || referral.currentCode() || '',
      deviceId: payload.deviceId || ads.visitorId() || '',
      inviteToken: payload.inviteToken || '',
      activityPathKey: payload.activityPathKey || '',
      activityCode: payload.activityCode || '',
      grantToken: payload.grantToken || '',
    }
    return post<SsoStartReply>('/v1/consumer/auth/sso/start', body)
  }

  /**
   * 单点登录回调：核对 state 并换取本商城令牌（账户中心回错误时 token 为空）。
   * rpc SsoCallback (SsoCallbackRequest) returns (SsoCallbackReply)
   */
  function ssoCallback(payload: SsoCallbackRequest): Promise<SsoCallbackReply> {
    return post<SsoCallbackReply>('/v1/consumer/auth/sso/callback', payload)
  }

  /**
   * 登出后要跳转的账户中心登出地址；没有账户中心时为空。
   * rpc SsoLogoutUrl (SsoLogoutUrlRequest) returns (SsoLogoutUrlReply)
   */
  function ssoLogoutUrl(): Promise<SsoLogoutUrlReply> {
    return post<SsoLogoutUrlReply>('/v1/consumer/auth/sso/logout-url', {})
  }

  /**
   * 登出：令牌代次 +1，该用户此前签发的所有 JWT 立即失效
   * rpc Logout (LogoutRequest) returns (LogoutReply)
   */
  function logout(payload?: LogoutRequest): Promise<LogoutReply> {
    return post<LogoutReply>('/v1/consumer/auth/logout', payload ?? {})
  }

  /**
   * 登录态改密（旧密码验新密码）
   * rpc ChangePassword (ChangePasswordRequest) returns (ChangePasswordReply)
   */
  function changePassword(payload: ChangePasswordRequest): Promise<ChangePasswordReply> {
    return put<ChangePasswordReply>('/v1/consumer/auth/password', payload)
  }

  /**
   * 绑定 / 换绑邮箱（验新邮箱的验证码）
   * rpc BindEmail (BindEmailRequest) returns (BindEmailReply)
   */
  function bindEmail(payload: BindEmailRequest): Promise<BindEmailReply> {
    return put<BindEmailReply>('/v1/consumer/auth/email', payload)
  }

  /**
   * 绑定 / 换绑手机（验新手机的验证码）
   * rpc BindPhone (BindPhoneRequest) returns (BindPhoneReply)
   */
  function bindPhone(payload: BindPhoneRequest): Promise<BindPhoneReply> {
    return put<BindPhoneReply>('/v1/consumer/auth/phone', payload)
  }

  /**
   * 首次设置支付密码（6 位数字）
   * rpc SetPaymentPassword (SetConsumerPaymentPasswordRequest) returns (Empty)
   */
  function setPaymentPassword(payload: SetConsumerPaymentPasswordRequest): Promise<Empty> {
    return post<Empty>('/v1/consumer/profile/payment-password', payload)
  }

  /**
   * 修改支付密码（旧密码验新密码）
   * rpc ChangePaymentPassword (ChangeConsumerPaymentPasswordRequest) returns (Empty)
   */
  function changePaymentPassword(payload: ChangeConsumerPaymentPasswordRequest): Promise<Empty> {
    return put<Empty>('/v1/consumer/profile/payment-password', payload)
  }

  /**
   * 更新账号设置（语言、推送通知、短信通知、深色模式等）
   * rpc UpdateSettings (UpdateSettingsRequest) returns (SettingsReply)
   */
  function updateSettings(payload: UpdateSettingsRequest): Promise<SettingsReply> {
    return put<SettingsReply>('/v1/consumer/profile/settings', payload)
  }

  /**
   * 更新默认接收信息（收卡密邮箱 / 手机）
   * rpc UpdateDeliveryInfo (UpdateDeliveryInfoRequest) returns (DeliveryInfoReply)
   */
  function updateDeliveryInfo(payload: UpdateDeliveryInfoRequest): Promise<DeliveryInfoReply> {
    return put<DeliveryInfoReply>('/v1/consumer/profile/delivery-info', payload)
  }

  /**
   * 接收账号簿列表
   * rpc ListReceivingAccounts (ListReceivingAccountsRequest) returns (ListReceivingAccountsReply)
   */
  function listReceivingAccounts(): Promise<ListReceivingAccountsReply> {
    return get<ListReceivingAccountsReply>('/v1/consumer/account/receiving-accounts')
  }

  /**
   * 新增接收账号（收卡密邮箱 / 短信手机）
   * rpc CreateReceivingAccount (CreateReceivingAccountRequest) returns (ReceivingAccountItem)
   */
  function createReceivingAccount(payload: CreateReceivingAccountRequest): Promise<ReceivingAccountItem> {
    return post<ReceivingAccountItem>('/v1/consumer/account/receiving-accounts', payload)
  }

  /**
   * 修改接收账号
   * rpc UpdateReceivingAccount (UpdateReceivingAccountRequest) returns (ReceivingAccountItem)
   */
  function updateReceivingAccount(id: string, payload: { label: string; content: string }): Promise<ReceivingAccountItem> {
    return put<ReceivingAccountItem>(`/v1/consumer/account/receiving-accounts/${id}`, payload)
  }

  /**
   * 删除接收账号
   * rpc DeleteReceivingAccount (ReceivingAccountIdRequest) returns (Empty)
   */
  function deleteReceivingAccount(id: string): Promise<Empty> {
    return del<Empty>(`/v1/consumer/account/receiving-accounts/${id}`)
  }

  /**
   * 设为默认接收账号
   * rpc SetDefaultReceivingAccount (ReceivingAccountIdRequest) returns (ReceivingAccountItem)
   */
  function setDefaultReceivingAccount(id: string): Promise<ReceivingAccountItem> {
    return post<ReceivingAccountItem>(`/v1/consumer/account/receiving-accounts/${id}/default`, {})
  }

  /**
   * 获取个人中心聚合数据（需要 Token）
   * rpc GetProfile (GetProfileRequest) returns (ProfileReply)
   */
  function getProfile(_payload?: GetProfileRequest): Promise<ProfileReply> {
    return get<ProfileReply>('/v1/consumer/profile')
  }

  return {
    createGuestSession,
    login,
    register,
    verifyEmail,
    resendVerifyEmail,
    forgotPasswordCode,
    resetPassword,
    sendSmsCode,
    sendEmailCode,
    getMe,
    logout,
    ssoStart,
    ssoCallback,
    ssoLogoutUrl,
    changePassword,
    bindEmail,
    bindPhone,
    setPaymentPassword,
    changePaymentPassword,
    updateSettings,
    updateDeliveryInfo,
    listReceivingAccounts,
    createReceivingAccount,
    updateReceivingAccount,
    deleteReceivingAccount,
    setDefaultReceivingAccount,
    getProfile,
  }
}
