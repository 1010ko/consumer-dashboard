<template>
  <div class="flex min-h-screen flex-col bg-bg">
    <!-- Top bar -->
    <header class="flex h-16 items-center justify-between px-4 tab:px-8">
      <NuxtLink to="/" class="flex items-center gap-2 no-underline">
        <img src="/logo.png" alt="FuloMax" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-8 object-contain" />
        <span class="text-[17px] font-extrabold tracking-tighter text-white">FuloMax</span>
      </NuxtLink>
      <NuxtLink to="/" class="btn btn--ghost btn--sm no-underline">
        <UIcon name="i-lucide-arrow-left" class="size-4" />
        {{ $t('login.backHome') }}
      </NuxtLink>
    </header>

    <!-- Auth card -->
    <main class="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div class="card w-full max-w-[440px] p-6 tab:p-8">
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

        <!-- Title -->
        <div class="mt-6">
          <h1 class="h-section text-white">{{ cardTitle }}</h1>
          <p class="sub mt-1">{{ cardSubtitle }}</p>
          <p v-if="errorMsg" class="mt-3 text-xs font-semibold text-red-hover">{{ errorMsg }}</p>
          <p v-else-if="successMsg" class="mt-3 text-xs font-semibold text-green">{{ successMsg }}</p>
        </div>

        <Transition name="fade-tab" mode="out-in">
          <!-- 1. Login -->
          <form v-if="activeTab === 'login'" id="form-login" key="login" class="mt-6 flex flex-col gap-4" @submit.prevent="handleLogin">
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
                  class="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-n56 transition-colors duration-150 hover:text-white"
                  :aria-label="$t('login.passwordLabel')"
                  @click="showPassword = !showPassword"
                >
                  <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between">
              <label class="flex items-center gap-2 text-sm font-semibold text-n72">
                <input v-model="loginForm.remember" type="checkbox" class="size-4 rounded accent-accent" />
                {{ $t('login.rememberMe') }}
              </label>
              <button type="button" class="text-sm font-bold text-n72 transition-colors duration-150 hover:text-white" @click="activeTab = 'forgot'">
                {{ $t('login.forgotPassword') }}
              </button>
            </div>

            <button id="btn-login-submit" type="submit" class="btn btn--filled btn--lg mt-2 w-full" :disabled="loading">
              <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
              <span v-else>{{ $t('login.loginBtn') }}</span>
            </button>

            <p class="text-center text-sm font-semibold text-n56">
              {{ $t('login.firstTime') }}
              <button type="button" class="font-bold text-n72 transition-colors duration-150 hover:text-white" @click="activeTab = 'register'">
                {{ $t('login.registerNow') }}
              </button>
            </p>
          </form>

          <!-- 2. Register -->
          <form v-else-if="activeTab === 'register'" id="form-register" key="register" class="mt-6 flex flex-col gap-4" @submit.prevent="handleRegister">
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
                  class="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-n56 transition-colors duration-150 hover:text-white"
                  :aria-label="$t('login.passwordLabel')"
                  @click="showRegPassword = !showRegPassword"
                >
                  <UIcon :name="showRegPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
                </button>
              </div>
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

            <label id="label-agreement" class="flex items-start gap-2 text-sm font-semibold text-n72">
              <input v-model="regForm.agreementAccepted" type="checkbox" class="mt-0.5 size-4 shrink-0 rounded accent-accent" />
              <span>
                {{ $t('login.agreeTermsPrefix') }}
                <NuxtLink to="/customer-service?doc=terms" class="font-bold text-white no-underline transition-colors duration-150 hover:text-accent">{{ $t('login.userAgreement') }}</NuxtLink>
                {{ $t('login.and') }}
                <NuxtLink to="/customer-service?doc=privacy" class="font-bold text-white no-underline transition-colors duration-150 hover:text-accent">{{ $t('login.privacyPolicy') }}</NuxtLink>
              </span>
            </label>

            <button id="btn-register-submit" type="submit" class="btn btn--filled btn--lg mt-2 w-full" :disabled="loading">
              <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
              <span v-else>{{ $t('login.registerBtn') }}</span>
            </button>

            <p class="text-center text-sm font-semibold text-n56">
              {{ $t('login.hasAccount') }}
              <button type="button" class="font-bold text-n72 transition-colors duration-150 hover:text-white" @click="activeTab = 'login'">
                {{ $t('login.tabLogin') }}
              </button>
            </p>
          </form>

          <!-- 3. Forgot password -->
          <form v-else id="form-forgot" key="forgot" class="mt-6 flex flex-col gap-4" @submit.prevent="handleResetPassword">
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
                  class="btn btn--tonal btn--md h-12 shrink-0 rounded-xl tabular-nums"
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
                  class="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-n56 transition-colors duration-150 hover:text-white"
                  :aria-label="$t('login.newPasswordLabel')"
                  @click="showForgotPassword = !showForgotPassword"
                >
                  <UIcon :name="showForgotPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-4" />
                </button>
              </div>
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

            <button id="btn-forgot-submit" type="submit" class="btn btn--filled btn--lg mt-2 w-full" :disabled="loading">
              <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
              <span v-else>{{ $t('login.resetPasswordBtn') }}</span>
            </button>
          </form>
        </Transition>
      </div>

      <!-- Legal -->
      <p class="mt-6 text-center text-xs font-semibold text-n56">
        <NuxtLink to="/customer-service?doc=terms" class="no-underline transition-colors duration-150 hover:text-white">{{ $t('footer.termsOfUse') }}</NuxtLink>
        <span class="mx-2 text-n32">·</span>
        <NuxtLink to="/customer-service?doc=privacy" class="no-underline transition-colors duration-150 hover:text-white">{{ $t('footer.privacyPolicy') }}</NuxtLink>
      </p>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const { t } = useI18n()
const authStore = useAuthStore()
const authApi = useAuthApi()
const router = useRouter()
const route = useRoute()

const activeTab = ref<'login' | 'register' | 'forgot'>(route.query.tab === 'register' ? 'register' : 'login')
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
    if (res.token) {
      authStore.setToken(res.token)
    }

    try {
      const me = await authApi.getMe()
      authStore.setUser(me)
    } catch {}

    await router.push('/')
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
  if (regForm.password !== regForm.confirmPassword) {
    errorMsg.value = t('login.passwordMismatch')
    return
  }
  if (!regForm.agreementAccepted) {
    errorMsg.value = t('login.agreeRequired')
    return
  }
  loading.value = true
  try {
    const res = await authApi.register({
      email: regForm.email,
      password: regForm.password,
      nickname: regForm.nickname,
      agreementAccepted: regForm.agreementAccepted,
    })
    if (res.token) {
      authStore.setToken(res.token)
      try {
        const me = await authApi.getMe()
        authStore.setUser(me)
      } catch {}
    }

    successMsg.value = t('login.regSuccess')
    setTimeout(() => {
      router.push('/')
    }, 2000)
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

onMounted(() => {
  checkVerifyEmailToken()
})
</script>

<style scoped>
.fade-tab-enter-active,
.fade-tab-leave-active { transition: opacity 0.12s ease-in-out; }
.fade-tab-enter-from,
.fade-tab-leave-to { opacity: 0; }
</style>
