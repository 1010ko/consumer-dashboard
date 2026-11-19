<template>
  <UModal
    v-model:open="modalOpen"
    :title="cardTitle"
    :description="cardSubtitle"
    :ui="{
      content: 'w-[calc(100vw-3rem)] max-w-[320px] max-h-[calc(100dvh-1.5rem)] sm:w-full sm:max-w-[440px]',
      header: 'flex flex-col items-center text-center px-3 pt-3 pb-0 sm:px-8 sm:pt-6 sm:pb-2',
      body: 'overflow-y-auto px-3 py-2 [&_.btn--lg]:h-10 [&_.field]:h-10 [&_.label]:mb-1 [&_.tab]:h-9 sm:px-6 sm:py-4 sm:[&_.btn--lg]:h-12 sm:[&_.field]:h-12 sm:[&_.label]:mb-2',
      wrapper: 'w-full flex flex-col items-center text-center',
      title: 'text-lg font-bold tracking-tight text-fg sm:text-2xl',
      description: 'hidden sm:mt-1.5 sm:block sm:text-sm sm:font-normal sm:leading-5 sm:text-n56 sm:text-center',
    }"
  >
    <template #body>
      <!-- Tabs / back -->
      <div v-if="activeTab !== 'forgot'" class="tabs w-full">
        <button
          id="tab-login"
          type="button"
          class="tab flex-1"
          :class="{ 'tab--active': activeTab === 'login' }"
          @click="activeTab = 'login'"
        >
          {{ $t('login.tabLogin') }}
        </button>
        <button
          id="tab-register"
          type="button"
          class="tab flex-1"
          :class="{ 'tab--active': activeTab === 'register' }"
          @click="activeTab = 'register'"
        >
          {{ $t('login.tabRegister') }}
        </button>
      </div>
      <button v-else type="button" class="btn btn--ghost btn--sm -ml-3" @click="activeTab = 'login'">
        <UIcon name="i-lucide-arrow-left" class="size-4" />
        {{ $t('login.backToLogin') }}
      </button>

      <p v-if="errorMsg" class="mt-3 text-xs font-semibold text-red-hover sm:mt-4">{{ errorMsg }}</p>
      <p v-else-if="successMsg" class="mt-3 text-xs font-semibold text-green sm:mt-4">{{ successMsg }}</p>

      <!-- Form wrapper for smooth height animation -->
      <div ref="formWrapperRef" class="form-height-wrapper">
      <!-- 1. Login -->
      <form v-if="activeTab === 'login'" id="form-login" key="login" class="mt-3 flex flex-col gap-2.5 sm:mt-5 sm:gap-4" @submit.prevent="handleLogin">
        <div>
          <label class="label" for="input-login-account">{{ $t('login.accountLabel') }}</label>
          <input
            id="input-login-account"
            v-model="loginForm.account"
            type="text"
            class="field"
            autocomplete="username"
            :placeholder="$t('login.accountPlaceholder')"
          />
        </div>

        <div>
          <label class="label" for="input-login-password">{{ $t('login.passwordLabel') }}</label>
          <div class="relative">
            <input
              id="input-login-password"
              v-model="loginForm.password"
              :type="showPassword ? 'text' : 'password'"
              class="field pr-12"
              autocomplete="current-password"
              :placeholder="$t('login.passwordPlaceholder')"
            />
            <button
              type="button"
              class="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-n56 transition-colors duration-150 hover:text-fg"
              :aria-label="$t('login.passwordLabel')"
              @click="showPassword = !showPassword"
            >
              <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between gap-3">
          <label class="flex items-center gap-2 text-xs font-semibold text-n72 sm:text-sm">
            <input v-model="loginForm.remember" type="checkbox" class="size-4 rounded accent-accent" />
            {{ $t('login.rememberMe') }}
          </label>
          <button type="button" class="text-xs font-bold text-n72 transition-colors duration-150 hover:text-fg sm:text-sm" @click="activeTab = 'forgot'">
            {{ $t('login.forgotPassword') }}
          </button>
        </div>

        <button id="btn-login-submit" type="submit" class="btn btn--filled btn--lg mt-1 w-full sm:mt-2" :disabled="loading">
          <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
          <span v-else>{{ $t('login.loginBtn') }}</span>
        </button>
      </form>

      <!-- 2. Register -->
      <form v-else-if="activeTab === 'register'" id="form-register" key="register" class="mt-3 flex flex-col gap-2.5 sm:mt-5 sm:gap-4" @submit.prevent="handleRegister">
        <div>
          <label class="label" for="input-reg-email">{{ $t('login.emailLabel') }}</label>
          <input
            id="input-reg-email"
            v-model="regForm.email"
            type="email"
            class="field"
            autocomplete="email"
            :placeholder="$t('login.regEmailPlaceholder')"
          />
        </div>

        <div>
          <label class="label" for="input-reg-nickname">{{ $t('login.nicknameLabel') }}</label>
          <input
            id="input-reg-nickname"
            v-model="regForm.nickname"
            type="text"
            class="field"
            autocomplete="nickname"
            :placeholder="$t('login.nicknamePlaceholder')"
          />
        </div>

        <div>
          <label class="label" for="input-reg-password">{{ $t('login.passwordLabel') }}</label>
          <div class="relative">
            <input
              id="input-reg-password"
              v-model="regForm.password"
              :type="showRegPassword ? 'text' : 'password'"
              class="field pr-12"
              autocomplete="new-password"
              :placeholder="$t('login.regPasswordPlaceholder')"
            />
            <button
              type="button"
              class="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-n56 transition-colors duration-150 hover:text-fg"
              :aria-label="$t('login.passwordLabel')"
              @click="showRegPassword = !showRegPassword"
            >
              <UIcon :name="showRegPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
            </button>
          </div>
          <PasswordStrengthIndicator :password="regForm.password" />
        </div>

        <div>
          <label class="label" for="input-reg-confirm-password">{{ $t('login.confirmPasswordLabel') }}</label>
          <input
            id="input-reg-confirm-password"
            v-model="regForm.confirmPassword"
            :type="showRegPassword ? 'text' : 'password'"
            class="field"
            :class="{ 'ring-red-32 focus:ring-red-32': regMismatch }"
            autocomplete="new-password"
            :placeholder="$t('login.confirmPasswordPlaceholder')"
          />
          <p v-if="regMismatch" class="mt-1.5 text-xs font-semibold text-red-hover">{{ $t('login.passwordMismatch') }}</p>
        </div>

        <label id="label-agreement" class="flex items-start gap-2 text-[11px] font-semibold leading-4 text-n72 sm:text-sm sm:leading-5">
          <input v-model="regForm.agreementAccepted" type="checkbox" class="mt-0.5 size-4 shrink-0 rounded accent-accent" />
          <span>
            {{ $t('login.agreeTermsPrefix') }}
            <button
              type="button"
              class="font-bold text-fg underline-offset-2 transition-colors duration-150 hover:text-accent hover:underline"
              @click="openPolicyModal('terms')"
            >{{ $t('login.userAgreement') }}</button>
            {{ $t('login.and') }}
            <button
              type="button"
              class="font-bold text-fg underline-offset-2 transition-colors duration-150 hover:text-accent hover:underline"
              @click="openPolicyModal('privacy')"
            >{{ $t('login.privacyPolicy') }}</button>
          </span>
        </label>

        <button id="btn-register-submit" type="submit" class="btn btn--filled btn--lg mt-1 w-full sm:mt-2" :disabled="loading">
          <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
          <span v-else>{{ $t('login.registerBtn') }}</span>
        </button>
      </form>

      <!-- 3. Forgot password -->
      <form v-else id="form-forgot" key="forgot" class="mt-3 flex flex-col gap-2.5 sm:mt-5 sm:gap-4" @submit.prevent="handleResetPassword">
        <div>
          <label class="label" for="input-forgot-email">{{ $t('login.forgotEmailLabel') }}</label>
          <input
            id="input-forgot-email"
            v-model="forgotForm.email"
            type="email"
            class="field"
            autocomplete="email"
            :placeholder="$t('login.forgotEmailPlaceholder')"
          />
        </div>

        <div>
          <label class="label" for="input-forgot-code">{{ $t('login.codeLabel') }}</label>
          <div class="flex gap-2">
            <input
              id="input-forgot-code"
              v-model="forgotForm.code"
              type="text"
              inputmode="numeric"
              class="field"
              :placeholder="$t('login.codePlaceholder')"
              maxlength="6"
            />
            <button
              id="btn-send-forgot-code"
              type="button"
              class="btn btn--tonal btn--md h-10 shrink-0 rounded-xl tabular-nums sm:h-12"
              :disabled="forgotCooldown > 0 || sendingForgotEmail"
              @click="handleSendForgotCode"
            >
              <UIcon v-if="sendingForgotEmail" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              <span v-else>{{ forgotCooldown > 0 ? `${forgotCooldown}s` : $t('login.sendCode') }}</span>
            </button>
          </div>
        </div>

        <div>
          <label class="label" for="input-forgot-new-password">{{ $t('login.newPasswordLabel') }}</label>
          <div class="relative">
            <input
              id="input-forgot-new-password"
              v-model="forgotForm.newPassword"
              :type="showForgotPassword ? 'text' : 'password'"
              class="field pr-12"
              autocomplete="new-password"
              :placeholder="$t('login.newPasswordPlaceholder')"
            />
            <button
              type="button"
              class="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-n56 transition-colors duration-150 hover:text-fg"
              :aria-label="$t('login.newPasswordLabel')"
              @click="showForgotPassword = !showForgotPassword"
            >
              <UIcon :name="showForgotPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
            </button>
          </div>
          <PasswordStrengthIndicator :password="forgotForm.newPassword" />
        </div>

        <div>
          <label class="label" for="input-forgot-confirm-password">{{ $t('login.confirmPasswordLabel') }}</label>
          <input
            id="input-forgot-confirm-password"
            v-model="forgotForm.confirmPassword"
            :type="showForgotPassword ? 'text' : 'password'"
            class="field"
            :class="{ 'ring-red-32 focus:ring-red-32': forgotMismatch }"
            autocomplete="new-password"
            :placeholder="$t('login.confirmPasswordPlaceholder')"
          />
          <p v-if="forgotMismatch" class="mt-1.5 text-xs font-semibold text-red-hover">{{ $t('login.passwordMismatch') }}</p>
        </div>

        <button id="btn-forgot-submit" type="submit" class="btn btn--filled btn--lg mt-1 w-full sm:mt-2" :disabled="loading">
          <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
          <span v-else>{{ $t('login.resetPasswordBtn') }}</span>
        </button>
      </form>
      </div>


      <!-- Legal -->
      <p v-if="activeTab !== 'register'" class="mt-3 text-center text-[11px] font-semibold text-n56 sm:mt-5 sm:text-xs">
        <button
          type="button"
          class="transition-colors duration-150 hover:text-fg hover:underline"
          @click="openPolicyModal('terms')"
        >{{ $t('footer.termsOfUse') }}</button>
        <span class="mx-2 text-n32">·</span>
        <button
          type="button"
          class="transition-colors duration-150 hover:text-fg hover:underline"
          @click="openPolicyModal('privacy')"
        >{{ $t('footer.privacyPolicy') }}</button>
      </p>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { returnPathWithoutAuth } from '~/utils/sso'
import { clearVerifyReturn, saveVerifyReturn } from '~/utils/verify-return'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const authApi = useAuthApi()
const referral = useReferral()
const router = useRouter()
const route = useRoute()
const storeContext = useStoreContext()
const { open, tab: activeTab, redirect, verifyReturn, enterpriseRegistration, close } = useAuthModal()
const { isHub } = useSsoHub()

// ─── 0. 单点登录（同商户各地区商城共用账户中心）────────────────────────────────
// 商城上打开登录 / 注册：先发起单点登录整页跳到账户中心；商城没有可用账户中心（SSO_UNAVAILABLE 等）时
// 本会话不再尝试，照旧在本弹窗里登录。账户中心页面（isHub）就是这个弹窗本身，不再发起。
const ssoPending = ref(false)
const ssoOff = useState<boolean>('sso-off', () => false)
const modalOpen = computed({
  get: () => open.value && !ssoPending.value,
  set: (v: boolean) => { open.value = v },
})

watch([open, activeTab], async ([isOpen, tab]) => {
  if (!import.meta.client || !isOpen || isHub.value || ssoOff.value || ssoPending.value) return
  if (tab !== 'login' && tab !== 'register') return
  ssoPending.value = true
  try {
    if (tab === 'register' && verifyReturn.value) saveVerifyReturn(verifyReturn.value)
    const res = await authApi.ssoStart({
      returnTo: redirect.value || returnPathWithoutAuth(route.path, route.query),
      prompt: tab === 'register' ? 'create' : '',
      uiLocales: String(locale.value || ''),
      inviteToken: String(route.query.inviteToken || ''),
      ...enterpriseRegistration.value,
    })
    if (!res.authorizeUrl) throw new Error('sso unavailable')
    window.location.assign(res.authorizeUrl)
  } catch {
    ssoOff.value = true
    ssoPending.value = false
  }
}, { immediate: true })

// 账户中心上关掉弹窗 = 不登录了，回到发起登录的商城首页。
watch(open, (isOpen) => {
  if (!isOpen && isHub.value && import.meta.client) {
    window.location.assign(storeContext.store.value?.canonicalBaseUrl || '/')
  }
})
const { policies, fetchPolicies } = useStorePolicies()
const { openPolicyModal } = usePolicyModal()

// 打开弹窗时拉取商城的协议文档地址（若已缓存则不重复拉取）
watch(open, (isOpen) => {
  if (isOpen) {
    fetchPolicies()
  }
}, { immediate: true })

// 邮箱验证后回原页面：只在注册时记下（切到注册视图 / 提交注册），登录成功清掉（见 utils/verify-return）
watch([open, activeTab], ([isOpen, tab]) => {
  if (isOpen && tab === 'register' && verifyReturn.value) saveVerifyReturn(verifyReturn.value)
})

const formWrapperRef = ref<HTMLElement | null>(null)

watch(activeTab, async () => {
  const el = formWrapperRef.value
  if (!el) return
  // 记录当前高度
  const fromHeight = el.offsetHeight
  // 等 DOM 更新（v-if 切换完成）
  await nextTick()
  // 测量新高度
  const toHeight = el.scrollHeight
  if (fromHeight === toHeight) return
  // 锁定当前高度并开启过渡
  el.style.height = `${fromHeight}px`
  el.style.overflow = 'hidden'
  // 下一帧开始动画
  requestAnimationFrame(() => {
    el.style.transition = 'height 0.45s cubic-bezier(0.4, 0, 0.2, 1)'
    el.style.height = `${toHeight}px`
  })
  // 动画结束后恢复 auto
  setTimeout(() => {
    el.style.height = ''
    el.style.overflow = ''
    el.style.transition = ''
  }, 480)
})

const loading = ref(false)

const cardTitle = computed(() => {
  if (activeTab.value === 'register') return t('login.tabRegister')
  if (activeTab.value === 'forgot') return t('login.tabForgot')
  return t('login.tabLogin')
})
const cardSubtitle = computed(() => {
  if (activeTab.value === 'register') return t('login.registerSubtitle')
  if (activeTab.value === 'forgot') return t('login.forgotSubtitle')
  return t('login.loginSubtitle')
})

const sendingForgotEmail = ref(false)
const forgotCooldown = ref(0)

const errorMsg = ref('')
const successMsg = ref('')
const showPassword = ref(false)
const showRegPassword = ref(false)
const showForgotPassword = ref(false)

const toast = useToast()

watch(errorMsg, (val) => {
  if (val) {
    toast.add({ title: val, color: 'error', icon: 'i-lucide-circle-x' })
  }
})

watch(successMsg, (val) => {
  if (val) {
    toast.add({ title: val, color: 'success', icon: 'i-lucide-circle-check' })
  }
})

// ─── 1. Login ────────────────────────────────────────────────────────────────
const loginForm = reactive({
  account: '',
  password: '',
  remember: true,
})

async function handleLogin() {
  errorMsg.value = ''
  successMsg.value = ''
  if (!loginForm.account || !loginForm.password) {
    errorMsg.value = t('login.accountRequired')
    return
  }
  loading.value = true
  try {
    const res = await authApi.login({
      account: loginForm.account,
      password: loginForm.password,
    })
    // 账户中心上登录：回到发起登录的商城（商城在回调里换取自己的令牌）
    if (res.redirectUrl) {
      window.location.assign(res.redirectUrl)
      return
    }
    if (res.token) {
      authStore.setToken(res.token)
      referral.bindPending()
    }
    clearVerifyReturn()

    try {
      const me = await authApi.getMe()
      authStore.setUser(me)
    } catch {}

    await finishAuth()
  } catch (err: any) {
    errorMsg.value = err.message || t('common.networkError')
  } finally {
    loading.value = false
  }
}

// ─── 2. Register（新接口：邮箱+密码注册，发激活链接邮件） ──────────────────
const regForm = reactive({
  email: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  agreementAccepted: false,
})
const regMismatch = computed(() => !!regForm.confirmPassword && regForm.confirmPassword !== regForm.password)

async function handleRegister() {
  errorMsg.value = ''
  successMsg.value = ''
  if (!regForm.email || !regForm.nickname || !regForm.password) {
    errorMsg.value = t('login.accountRequired')
    return
  }
  const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailReg.test(regForm.email)) {
    errorMsg.value = t('login.emailInvalid')
    return
  }
  if (regForm.password.length < 6 || regForm.password.length > 20) {
    errorMsg.value = t('login.passwordLength')
    return
  }
  const hasLetter = /[a-zA-Z]/.test(regForm.password)
  const hasNumber = /\d/.test(regForm.password)
  if (!hasLetter || !hasNumber) {
    errorMsg.value = t('login.passwordRuleError')
    return
  }
  if (regForm.password !== regForm.confirmPassword) {
    errorMsg.value = t('login.passwordMismatch')
    return
  }
  if (!regForm.agreementAccepted) {
    errorMsg.value = t('login.agreeRequired')
    return
  }
  if (verifyReturn.value) saveVerifyReturn(verifyReturn.value)
  loading.value = true
  try {
    const res = await authApi.register({
      email: regForm.email,
      password: regForm.password,
      nickname: regForm.nickname,
      agreementAccepted: regForm.agreementAccepted,
      inviteToken: String(route.query.inviteToken || ''),
      ...enterpriseRegistration.value,
    })
    if (res.redirectUrl) {
      successMsg.value = t('login.regSuccess')
      setTimeout(() => { window.location.assign(res.redirectUrl) }, 1200)
      return
    }
    if (res.token) {
      authStore.setToken(res.token)
      referral.bindPending()
      try {
        const me = await authApi.getMe()
        authStore.setUser(me)
      } catch {}
    }

    successMsg.value = t('login.regSuccess')
    if (res.token) {
      setTimeout(() => { finishAuth() }, 1200)
    } else {
      setTimeout(() => { activeTab.value = 'login' }, 1500)
    }
  } catch (err: any) {
    errorMsg.value = err.message || t('common.networkError')
  } finally {
    loading.value = false
  }
}

// ─── 3. Forgot Password（新接口：forgot-code + reset-password） ─────────────
const forgotForm = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: '',
})
const forgotMismatch = computed(() => !!forgotForm.confirmPassword && forgotForm.confirmPassword !== forgotForm.newPassword)

async function handleSendForgotCode() {
  errorMsg.value = ''
  successMsg.value = ''
  if (!forgotForm.email) {
    errorMsg.value = t('login.emailRequired')
    return
  }
  const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailReg.test(forgotForm.email)) {
    errorMsg.value = t('login.emailInvalid')
    return
  }
  sendingForgotEmail.value = true
  try {
    const res = await authApi.forgotPasswordCode({ email: forgotForm.email })
    successMsg.value = t('login.codeSent')
    if (res.cooldown > 0) {
      forgotCooldown.value = res.cooldown
      startForgotCooldownTimer()
    } else {
      forgotCooldown.value = 60
      startForgotCooldownTimer()
    }
  } catch (err: any) {
    errorMsg.value = err.message || t('common.networkError')
  } finally {
    sendingForgotEmail.value = false
  }
}

function startForgotCooldownTimer() {
  const timer = setInterval(() => {
    forgotCooldown.value -= 1
    if (forgotCooldown.value <= 0) {
      clearInterval(timer)
    }
  }, 1000)
}

async function handleResetPassword() {
  errorMsg.value = ''
  successMsg.value = ''
  if (!forgotForm.email || !forgotForm.code || !forgotForm.newPassword) {
    errorMsg.value = t('login.accountRequired')
    return
  }
  if (forgotForm.newPassword.length < 6 || forgotForm.newPassword.length > 20) {
    errorMsg.value = t('login.passwordLength')
    return
  }
  const hasForgotLetter = /[a-zA-Z]/.test(forgotForm.newPassword)
  const hasForgotNumber = /\d/.test(forgotForm.newPassword)
  if (!hasForgotLetter || !hasForgotNumber) {
    errorMsg.value = t('login.passwordRuleError')
    return
  }
  if (forgotForm.newPassword !== forgotForm.confirmPassword) {
    errorMsg.value = t('login.passwordMismatch')
    return
  }
  loading.value = true
  try {
    await authApi.resetPassword({
      email: forgotForm.email,
      code: forgotForm.code,
      newPassword: forgotForm.newPassword,
    })
    successMsg.value = t('login.resetSuccess')
    forgotForm.email = ''
    forgotForm.code = ''
    forgotForm.newPassword = ''
    forgotForm.confirmPassword = ''
    setTimeout(() => {
      activeTab.value = 'login'
    }, 1500)
  } catch (err: any) {
    errorMsg.value = err.message || t('common.networkError')
  } finally {
    loading.value = false
  }
}

// ─── 4. Check Verify Email Token in URL ────────────────────────────────────
async function checkVerifyEmailToken() {
  const token = (route.query.token as string) || (route.query.verify_token as string)
  if (token) {
    try {
      const res = await authApi.verifyEmail({ token })
      if (res.verified) {
        successMsg.value = t('login.loginSuccess')
      }
    } catch (err: any) {
      errorMsg.value = err.message || t('common.networkError')
    }
  }
}

watch(activeTab, () => {
  errorMsg.value = ''
  successMsg.value = ''
})

// ─── 5. Dialog lifecycle ─────────────────────────────────────────────────────
/** Close the dialog, strip `?auth=…` from the URL, then follow the pending redirect (if any). */
async function finishAuth() {
  const target = redirect.value
  close()
  await stripAuthQuery()
  if (target && target !== route.fullPath) await router.push(target)
}

async function stripAuthQuery() {
  const hasAuth = 'auth' in route.query
  if (!hasAuth && !('redirect' in route.query)) return
  const { auth: _a, redirect: _r, ...rest } = route.query
  // token / verify_token 只属于 ?auth=…&token= 邮箱验证；无 auth 时是页面自己的参数（如领取页 ?token=），保留
  if (hasAuth) {
    delete rest.token
    delete rest.verify_token
  }
  await router.replace({ path: route.path, query: rest })
}

/** `?auth=login|register[&redirect=/x][&token=…]` opens the dialog (set by the auth middleware and old /login links). */
async function syncFromRoute() {
  const q = route.query.auth
  if (q !== 'login' && q !== 'register') return
  // 邮箱激活链接先完成验证，再打开登录（单点登录会立即整页跳走）
  await checkVerifyEmailToken()
  activeTab.value = q
  redirect.value = sanitizeRedirect(route.query.redirect)
  open.value = true
}

watch(open, (isOpen) => {
  if (isOpen) {
    errorMsg.value = ''
    successMsg.value = ''
    loginForm.password = ''
  } else {
    stripAuthQuery()
  }
})

watch(() => route.query.auth, syncFromRoute)
onMounted(syncFromRoute)
</script>

<style scoped>
.form-height-wrapper {
  will-change: height;
}

/* 隐藏 Edge/IE 等浏览器原生密码框自带的显示/隐藏眼睛与清除按钮 */
input::-ms-reveal,
input::-ms-clear {
  display: none;
}
</style>
