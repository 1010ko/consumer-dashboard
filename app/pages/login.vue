<template>
  <div class="login-page">
    <!-- Ambient background glows -->
    <div class="glow glow-top-left" />
    <div class="glow glow-bottom-right" />

    <!-- Header -->
    <header class="login-header">
      <NuxtLink to="/" class="logo-link">
        <img src="/logo.png" alt="FuloMax" class="logo-img" />
        <span class="logo-text">FuloMax</span>
      </NuxtLink>
      <NuxtLink to="/" class="back-link">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        {{ $t('login.backHome') }}
      </NuxtLink>
    </header>

    <!-- Main content -->
    <main class="login-main">
      <!-- Left decorative panel -->
      <div class="login-left">
        <div class="left-badge">{{ $t('login.leftBadge') }}</div>
        <h2 class="left-title">{{ $t('login.leftTitle1') }}<br /><span class="gradient-text">{{ $t('login.leftTitle2') }}</span></h2>
        <p class="left-desc">{{ $t('login.leftDesc') }}</p>
        <div class="left-stats">
          <div class="stat-item">
            <span class="stat-num">500+</span>
            <span class="stat-label">{{ $t('login.statCategories') }}</span>
          </div>
          <div class="stat-divider" />
          <div class="stat-item">
            <span class="stat-num">99.9%</span>
            <span class="stat-label">{{ $t('login.statSatisfaction') }}</span>
          </div>
          <div class="stat-divider" />
          <div class="stat-item">
            <span class="stat-num">{{ $t('login.statUserCount') }}</span>
            <span class="stat-label">{{ $t('login.statUsers') }}</span>
          </div>
        </div>
        <div class="deco-card">
          <div>
            <div class="deco-card-title">{{ $t('login.instantDelivery') }}</div>
            <div class="deco-card-sub">{{ $t('login.instantDeliverySub') }}</div>
          </div>
        </div>
      </div>

      <!-- Right auth card -->
      <div class="auth-card">
        <!-- Tab switcher -->
        <div v-if="activeTab !== 'forgot'" class="tab-bar">
          <button
            id="tab-login"
            class="tab-btn"
            :class="{ active: activeTab === 'login' }"
            @click="activeTab = 'login'"
          >
            {{ $t('login.tabLogin') }}
          </button>
          <button
            id="tab-register"
            class="tab-btn"
            :class="{ active: activeTab === 'register' }"
            @click="activeTab = 'register'"
          >
            {{ $t('login.tabRegister') }}
          </button>
        </div>

        <div v-else class="forgot-header">
          <button class="back-login-btn" @click="activeTab = 'login'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            {{ $t('login.backToLogin') }}
          </button>
          <h3 class="forgot-title">{{ $t('login.tabForgot') }}</h3>
        </div>

        <!-- Success alert -->
        <Transition name="slide-down">
          <div v-if="successMsg" class="success-alert">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            {{ successMsg }}
          </div>
        </Transition>

        <!-- Error alert -->
        <Transition name="slide-down">
          <div v-if="errorMsg" class="error-alert">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {{ errorMsg }}
          </div>
        </Transition>

        <!-- Forms -->
        <Transition name="fade-tab" mode="out-in">
          <!-- 1. Login Form -->
          <form v-if="activeTab === 'login'" id="form-login" key="login" @submit.prevent="handleLogin">
            <div class="field-group">
              <label class="field-label">{{ $t('login.accountLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input
                  id="input-login-account"
                  v-model="loginForm.account"
                  type="text"
                  class="custom-input"
                  :placeholder="$t('login.accountPlaceholder')"
                />
              </div>
            </div>

            <div class="field-group">
              <label class="field-label">{{ $t('login.passwordLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-login-password"
                  v-model="loginForm.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="custom-input"
                  :placeholder="$t('login.passwordPlaceholder')"
                />
                <button type="button" class="eye-btn" @click="showPassword = !showPassword">
                  <svg v-if="!showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
            </div>

            <div class="login-options">
              <label class="remember-label">
                <input v-model="loginForm.remember" type="checkbox" class="custom-check" />
                <span class="check-box" />
                <span>{{ $t('login.rememberMe') }}</span>
              </label>
              <span class="forgot-link" @click="activeTab = 'forgot'">{{ $t('login.forgotPassword') }}</span>
            </div>

            <button id="btn-login-submit" type="submit" class="submit-btn" :disabled="loading">
              <span v-if="loading" class="btn-spinner" />
              <span v-else>{{ $t('login.loginBtn') }}</span>
            </button>

            <p class="switch-tip">
              {{ $t('login.firstTime') }}
              <span class="switch-link" @click="activeTab = 'register'">{{ $t('login.registerNow') }}</span>
            </p>
          </form>

          <!-- 2. Register Form (新接口：邮箱+密码注册，发激活链接邮件) -->
          <form v-else-if="activeTab === 'register'" id="form-register" key="register" @submit.prevent="handleRegister">
            <!-- 邮箱 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.emailLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <input
                  id="input-reg-email"
                  v-model="regForm.email"
                  type="email"
                  class="custom-input"
                  :placeholder="$t('login.regEmailPlaceholder')"
                />
              </div>
            </div>

            <!-- 昵称 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.nicknameLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input
                  id="input-reg-nickname"
                  v-model="regForm.nickname"
                  type="text"
                  class="custom-input"
                  :placeholder="$t('login.nicknamePlaceholder')"
                />
              </div>
            </div>

            <!-- 密码 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.passwordLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-reg-password"
                  v-model="regForm.password"
                  :type="showRegPassword ? 'text' : 'password'"
                  class="custom-input"
                  :placeholder="$t('login.regPasswordPlaceholder')"
                />
                <button type="button" class="eye-btn" @click="showRegPassword = !showRegPassword">
                  <svg v-if="!showRegPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
            </div>

            <!-- 确认密码 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.confirmPasswordLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-reg-confirm-password"
                  v-model="regForm.confirmPassword"
                  :type="showRegPassword ? 'text' : 'password'"
                  class="custom-input"
                  :class="{ 'input-error': regForm.confirmPassword && regForm.confirmPassword !== regForm.password }"
                  :placeholder="$t('login.confirmPasswordPlaceholder')"
                />
              </div>
              <p v-if="regForm.confirmPassword && regForm.confirmPassword !== regForm.password" class="field-error-tip">{{ $t('login.passwordMismatch') }}</p>
            </div>

            <label class="agreement-row" id="label-agreement">
              <input v-model="regForm.agreementAccepted" type="checkbox" class="custom-check" />
              <span class="check-box" />
              <span class="agreement-text">
                {{ $t('login.agreeTermsPrefix') }}
                <span class="gold-link">{{ $t('login.userAgreement') }}</span>
                {{ $t('login.and') }}
                <span class="gold-link">{{ $t('login.privacyPolicy') }}</span>
              </span>
            </label>

            <button id="btn-register-submit" type="submit" class="submit-btn" :disabled="loading">
              <span v-if="loading" class="btn-spinner" />
              <span v-else>{{ $t('login.registerBtn') }}</span>
            </button>

            <p class="switch-tip">
              {{ $t('login.hasAccount') }}
              <span class="switch-link" @click="activeTab = 'login'">{{ $t('login.tabLogin') }}</span>
            </p>
          </form>

          <!-- 3. Forgot Password Form (新接口：forgot-code + reset-password) -->
          <form v-else id="form-forgot" key="forgot" @submit.prevent="handleResetPassword">
            <!-- 邮箱 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.forgotEmailLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <input
                  id="input-forgot-email"
                  v-model="forgotForm.email"
                  type="email"
                  class="custom-input"
                  :placeholder="$t('login.forgotEmailPlaceholder')"
                />
              </div>
            </div>

            <!-- 邮箱验证码 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.codeLabel') }}</label>
              <div class="sms-row">
                <div class="input-wrapper" style="flex:1">
                  <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <input
                    id="input-forgot-code"
                    v-model="forgotForm.code"
                    type="text"
                    class="custom-input"
                    :placeholder="$t('login.codePlaceholder')"
                    maxlength="6"
                  />
                </div>
                <button
                  id="btn-send-forgot-code"
                  type="button"
                  class="sms-btn"
                  :disabled="forgotCooldown > 0 || sendingForgotEmail"
                  @click="handleSendForgotCode"
                >
                  <span v-if="sendingForgotEmail" class="btn-spinner small" />
                  <span v-else>{{ forgotCooldown > 0 ? `${forgotCooldown}s` : $t('login.sendCode') }}</span>
                </button>
              </div>
            </div>

            <!-- 新密码 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.newPasswordLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-forgot-new-password"
                  v-model="forgotForm.newPassword"
                  :type="showForgotPassword ? 'text' : 'password'"
                  class="custom-input"
                  :placeholder="$t('login.newPasswordPlaceholder')"
                />
                <button type="button" class="eye-btn" @click="showForgotPassword = !showForgotPassword">
                  <svg v-if="!showForgotPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
            </div>

            <!-- 确认新密码 -->
            <div class="field-group">
              <label class="field-label">{{ $t('login.confirmPasswordLabel') }}</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-forgot-confirm-password"
                  v-model="forgotForm.confirmPassword"
                  :type="showForgotPassword ? 'text' : 'password'"
                  class="custom-input"
                  :class="{ 'input-error': forgotForm.confirmPassword && forgotForm.confirmPassword !== forgotForm.newPassword }"
                  :placeholder="$t('login.confirmPasswordPlaceholder')"
                />
              </div>
              <p v-if="forgotForm.confirmPassword && forgotForm.confirmPassword !== forgotForm.newPassword" class="field-error-tip">{{ $t('login.passwordMismatch') }}</p>
            </div>

            <button id="btn-forgot-submit" type="submit" class="submit-btn" :disabled="loading">
              <span v-if="loading" class="btn-spinner" />
              <span v-else>{{ $t('login.resetPasswordBtn') }}</span>
            </button>
          </form>
        </Transition>
      </div>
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

const activeTab = ref<'login' | 'register' | 'forgot'>('login')
const loading = ref(false)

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
    toast.add({ title: val, color: 'error', icon: 'i-heroicons-x-circle' })
  }
})

watch(successMsg, (val) => {
  if (val) {
    toast.add({ title: val, color: 'success', icon: 'i-heroicons-check-circle' })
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
/* ── Page Shell ─────────────────────────────────────────────────────────── */
.login-page {
  min-height: 100vh;
  background: #0a0a0f;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

/* Ambient glow orbs */
.glow {
  position: fixed;
  border-radius: 50%;
  filter: blur(120px);
  pointer-events: none;
  z-index: 0;
}
.glow-top-left {
  width: 500px; height: 500px;
  background: radial-gradient(circle, rgba(255,215,0,0.07) 0%, transparent 70%);
  top: -150px; left: -150px;
}
.glow-bottom-right {
  width: 600px; height: 600px;
  background: radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%);
  bottom: -200px; right: -200px;
}

/* ── Header ─────────────────────────────────────────────────────────────── */
.login-header {
  position: relative;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 40px;
}
.logo-link {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}
.logo-img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}
.logo-text {
  font-size: 20px;
  font-weight: 900;
  color: #ffd700;
  letter-spacing: -0.5px;
}
.back-link {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #666;
  text-decoration: none;
  transition: color 0.2s;
}
.back-link:hover { color: #ffd700; }

/* ── Main Layout ────────────────────────────────────────────────────────── */
.login-main {
  position: relative;
  z-index: 10;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 64px;
  padding: 40px;
  max-width: 1100px;
  margin: 0 auto;
  width: 100%;
}

/* ── Left Decorative Panel ──────────────────────────────────────────────── */
.login-left {
  flex: 1;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.left-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: rgba(255,215,0,0.1);
  border: 1px solid rgba(255,215,0,0.2);
  border-radius: 100px;
  font-size: 12px;
  color: #ffd700;
  font-weight: 600;
  width: fit-content;
}
.left-title {
  font-size: 42px;
  font-weight: 900;
  line-height: 1.2;
  color: #fff;
  margin: 0;
}
.gradient-text {
  background: linear-gradient(135deg, #ffd700 0%, #f59e0b 50%, #fbbf24 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.left-desc {
  font-size: 15px;
  color: #888;
  line-height: 1.7;
  margin: 0;
}
.left-stats {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 20px 0;
  border-top: 1px solid rgba(255,255,255,0.06);
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.stat-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.stat-num {
  font-size: 22px;
  font-weight: 800;
  color: #ffd700;
  line-height: 1;
}
.stat-label {
  font-size: 12px;
  color: #666;
}
.stat-divider {
  width: 1px;
  height: 30px;
  background: rgba(255,255,255,0.08);
}
.deco-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  background: rgba(255,215,0,0.06);
  border: 1px solid rgba(255,215,0,0.15);
  border-radius: 14px;
}
.deco-card-title {
  font-size: 14px;
  font-weight: 700;
  color: #ffd700;
}
.deco-card-sub {
  font-size: 12px;
  color: #888;
  margin-top: 2px;
}

/* ── Auth Card ──────────────────────────────────────────────────────────── */
.auth-card {
  width: 100%;
  max-width: 400px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 24px;
  padding: 36px;
  backdrop-filter: blur(24px);
  box-shadow: 0 32px 64px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.04);
}

/* ── Tabs ───────────────────────────────────────────────────────── */
.tab-bar {
  display: flex;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 24px;
  gap: 4px;
}
.tab-btn {
  flex: 1;
  padding: 9px 0;
  font-size: 14px;
  font-weight: 600;
  border: none;
  background: transparent;
  cursor: pointer;
  color: #666;
  border-radius: 9px;
  transition: color 0.2s, background 0.2s, border-color 0.2s;
  border: 1px solid transparent;
}
.tab-btn.active {
  color: #ffd700;
  background: linear-gradient(135deg, rgba(255,215,0,0.14), rgba(255,215,0,0.07));
  border-color: rgba(255,215,0,0.22);
}
.tab-btn:not(.active):hover {
  color: #aaa;
}

.forgot-header {
  margin-bottom: 24px;
}
.back-login-btn {
  background: transparent;
  border: none;
  color: #888;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  padding: 0;
  margin-bottom: 10px;
  transition: color 0.2s;
}
.back-login-btn:hover { color: #ffd700; }
.forgot-title {
  font-size: 20px;
  font-weight: 800;
  color: #fff;
  margin: 0;
}

/* ── Alerts ────────────────────────────────────────────────────────── */
.error-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 11px 14px;
  background: rgba(239,68,68,0.08);
  border: 1px solid rgba(239,68,68,0.2);
  border-radius: 10px;
  color: #f87171;
  font-size: 13px;
  margin-bottom: 18px;
  line-height: 1.4;
}

.success-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 11px 14px;
  background: rgba(34,197,94,0.08);
  border: 1px solid rgba(34,197,94,0.2);
  border-radius: 10px;
  color: #4ade80;
  font-size: 13px;
  margin-bottom: 18px;
  line-height: 1.4;
}

/* ── Form Fields ────────────────────────────────────────────────────────── */
.field-group {
  margin-bottom: 16px;
}
.field-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #888;
  margin-bottom: 7px;
  letter-spacing: 0.3px;
}
.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.input-icon {
  position: absolute;
  left: 13px;
  color: #555;
  pointer-events: none;
  flex-shrink: 0;
}
.custom-input {
  width: 100%;
  height: 44px;
  padding: 0 40px 0 38px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.09);
  border-radius: 10px;
  color: #e0e0e0;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
  font-family: inherit;
  box-sizing: border-box;
}
.custom-input::placeholder { color: #444; }
.custom-input:focus {
  border-color: rgba(255,215,0,0.45);
  background: rgba(255,215,0,0.04);
  box-shadow: 0 0 0 3px rgba(255,215,0,0.07);
}
.custom-input.input-error {
  border-color: rgba(239,68,68,0.5);
  box-shadow: 0 0 0 3px rgba(239,68,68,0.07);
}
.field-error-tip {
  margin: 5px 0 0;
  font-size: 12px;
  color: #f87171;
}
.eye-btn {
  position: absolute;
  right: 12px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: #555;
  padding: 4px;
  display: flex;
  align-items: center;
  transition: color 0.2s;
}
.eye-btn:hover { color: #ffd700; }

/* ── SMS Row ────────────────────────────────────────────────────────────── */
.sms-row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.sms-btn {
  flex-shrink: 0;
  padding: 0 16px;
  height: 44px;
  background: rgba(255,215,0,0.08);
  border: 1px solid rgba(255,215,0,0.2);
  border-radius: 10px;
  color: #ffd700;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.2s, border-color 0.2s, opacity 0.2s;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 6px;
}
.sms-btn:hover:not(:disabled) {
  background: rgba(255,215,0,0.15);
  border-color: rgba(255,215,0,0.35);
}
.sms-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ── Login Options ──────────────────────────────────────────────────────── */
.login-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 22px;
  margin-top: 4px;
}
.remember-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 13px;
  color: #888;
  user-select: none;
}
.custom-check { display: none; }
.check-box {
  width: 16px;
  height: 16px;
  border: 1.5px solid rgba(255,255,255,0.15);
  border-radius: 4px;
  background: rgba(255,255,255,0.04);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}
.custom-check:checked + .check-box {
  background: #ffd700;
  border-color: #ffd700;
}
.custom-check:checked + .check-box::after {
  content: '';
  width: 9px;
  height: 5px;
  border-left: 2px solid #0a0a0f;
  border-bottom: 2px solid #0a0a0f;
  transform: rotate(-45deg) translateY(-1px);
  display: block;
}
.forgot-link {
  font-size: 13px;
  color: #ffd700;
  cursor: pointer;
  transition: opacity 0.2s;
}
.forgot-link:hover { opacity: 0.75; }

/* ── Submit Button ──────────────────────────────────────────────────────── */
.submit-btn {
  width: 100%;
  height: 48px;
  background: linear-gradient(135deg, #ffd700 0%, #f0c000 100%);
  border: none;
  border-radius: 12px;
  color: #0a0a0f;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 3px;
  cursor: pointer;
  transition: opacity 0.2s, transform 0.15s, box-shadow 0.2s;
  font-family: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 8px 24px rgba(255,215,0,0.25);
  margin-bottom: 20px;
}
.submit-btn:hover:not(:disabled) {
  opacity: 0.92;
  transform: translateY(-1px);
  box-shadow: 0 12px 32px rgba(255,215,0,0.35);
}
.submit-btn:active:not(:disabled) { transform: translateY(0); }
.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* ── Spinner ────────────────────────────────────────────────────────────── */
.btn-spinner {
  width: 18px;
  height: 18px;
  border: 2.5px solid rgba(0,0,0,0.25);
  border-top-color: #0a0a0f;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}
.btn-spinner.small {
  width: 14px;
  height: 14px;
  border-width: 2px;
  border-color: rgba(255,215,0,0.3);
  border-top-color: #ffd700;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Switch Tip ─────────────────────────────────────────────────────────── */
.switch-tip {
  text-align: center;
  font-size: 13px;
  color: #555;
  margin: 0;
}
.switch-link {
  color: #ffd700;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s;
}
.switch-link:hover { opacity: 0.8; }

/* ── Agreement ──────────────────────────────────────────────────────────── */
.agreement-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 20px;
  cursor: pointer;
  user-select: none;
}
.agreement-text {
  font-size: 12px;
  color: #666;
  line-height: 1.5;
}
.gold-link { color: #ffd700; cursor: pointer; }
.gold-link:hover { text-decoration: underline; }

/* ── Transitions ────────────────────────────────────────────────────────── */
.fade-tab-enter-active,
.fade-tab-leave-active { transition: all 0.2s ease; }
.fade-tab-enter-from { opacity: 0; transform: translateX(10px); }
.fade-tab-leave-to { opacity: 0; transform: translateX(-10px); }

.slide-down-enter-active,
.slide-down-leave-active { transition: all 0.25s ease; }
.slide-down-enter-from,
.slide-down-leave-to { opacity: 0; transform: translateY(-8px); }

/* ── Responsive ─────────────────────────────────────────────────────────── */
@media (max-width: 768px) {
  .login-left { display: none; }
  .login-main { padding: 20px; justify-content: center; }
  .auth-card { padding: 28px 24px; }
  .login-header { padding: 16px 20px; }
}
</style>
