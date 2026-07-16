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
        返回首页
      </NuxtLink>
    </header>

    <!-- Main content -->
    <main class="login-main">
      <!-- Left decorative panel -->
      <div class="login-left">
        <div class="left-badge">游戏充值 · 极速到账</div>
        <h2 class="left-title">全球顶级<br /><span class="gradient-text">游戏权益平台</span></h2>
        <p class="left-desc">覆盖 500+ 主流游戏，实时到账，安全可靠，7×24 小时客服保障</p>
        <div class="left-stats">
          <div class="stat-item">
            <span class="stat-num">500+</span>
            <span class="stat-label">游戏品类</span>
          </div>
          <div class="stat-divider" />
          <div class="stat-item">
            <span class="stat-num">99.9%</span>
            <span class="stat-label">好评率</span>
          </div>
          <div class="stat-divider" />
          <div class="stat-item">
            <span class="stat-num">200万+</span>
            <span class="stat-label">服务用户</span>
          </div>
        </div>
        <div class="deco-card">
          <!-- <div class="deco-card-icon">⚡</div> -->
          <div>
            <div class="deco-card-title">极速到账</div>
            <div class="deco-card-sub">平均到账时间 &lt; 30秒</div>
          </div>
        </div>
      </div>

      <!-- Right auth card -->
      <div class="auth-card">
        <!-- Tab switcher（flex，不用独立 indicator div，避免 grid 溢出问题） -->
        <div class="tab-bar">
          <button
            id="tab-login"
            class="tab-btn"
            :class="{ active: activeTab === 'login' }"
            @click="activeTab = 'login'"
          >
            登录
          </button>
          <button
            id="tab-register"
            class="tab-btn"
            :class="{ active: activeTab === 'register' }"
            @click="activeTab = 'register'"
          >
            注册
          </button>
        </div>

        <!-- Error alert -->
        <Transition name="slide-down">
          <div v-if="errorMsg" class="error-alert">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {{ errorMsg }}
          </div>
        </Transition>

        <!-- Forms -->
        <Transition name="fade-tab" mode="out-in">
          <!-- Login Form -->
          <form v-if="activeTab === 'login'" id="form-login" key="login" @submit.prevent="handleLogin">
            <div class="field-group">
              <label class="field-label">手机号 / 邮箱</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input
                  id="input-login-account"
                  v-model="loginForm.account"
                  type="text"
                  class="custom-input"
                  placeholder="请输入手机号或邮箱"
                />
              </div>
            </div>

            <div class="field-group">
              <label class="field-label">登录密码</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-login-password"
                  v-model="loginForm.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="custom-input"
                  placeholder="请输入密码"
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
                <span>记住我</span>
              </label>
              <span class="forgot-link">忘记密码？</span>
            </div>

            <button id="btn-login-submit" type="submit" class="submit-btn" :disabled="loading">
              <span v-if="loading" class="btn-spinner" />
              <span v-else>登 录</span>
            </button>

            <p class="switch-tip">
              首次登录？
              <span class="switch-link" @click="activeTab = 'register'">立即注册</span>
            </p>
          </form>

          <!-- Register Form -->
          <form v-else id="form-register" key="register" @submit.prevent="handleRegister">
            <!-- 邮箱 -->
            <div class="field-group">
              <label class="field-label">邮箱</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <input
                  id="input-reg-email"
                  v-model="regForm.email"
                  type="email"
                  class="custom-input"
                  placeholder="请输入邮箱地址"
                />
              </div>
            </div>

            <!-- 邮箱验证码 -->
            <div class="field-group">
              <label class="field-label">邮箱验证码</label>
              <div class="sms-row">
                <div class="input-wrapper" style="flex:1">
                  <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <input
                    id="input-reg-email-code"
                    v-model="regForm.emailCode"
                    type="text"
                    class="custom-input"
                    placeholder="请输入 6 位验证码"
                    maxlength="6"
                  />
                </div>
                <button
                  id="btn-send-email-code"
                  type="button"
                  class="sms-btn"
                  :disabled="emailCooldown > 0 || sendingEmail"
                  @click="handleSendEmailCode"
                >
                  <span v-if="sendingEmail" class="btn-spinner small" />
                  <span v-else>{{ emailCooldown > 0 ? `${emailCooldown}s 后重发` : '获取验证码' }}</span>
                </button>
              </div>
            </div>

            <!-- 昵称 -->
            <div class="field-group">
              <label class="field-label">昵称</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <input
                  id="input-reg-nickname"
                  v-model="regForm.nickname"
                  type="text"
                  class="custom-input"
                  placeholder="请输入昵称"
                />
              </div>
            </div>

            <!-- 密码 -->
            <div class="field-group">
              <label class="field-label">登录密码</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-reg-password"
                  v-model="regForm.password"
                  :type="showRegPassword ? 'text' : 'password'"
                  class="custom-input"
                  placeholder="6-20 位，包含字母与数字"
                />
                <button type="button" class="eye-btn" @click="showRegPassword = !showRegPassword">
                  <svg v-if="!showRegPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
            </div>

            <!-- 确认密码 -->
            <div class="field-group">
              <label class="field-label">确认密码</label>
              <div class="input-wrapper">
                <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input
                  id="input-reg-confirm-password"
                  v-model="regForm.confirmPassword"
                  :type="showRegPassword ? 'text' : 'password'"
                  class="custom-input"
                  :class="{ 'input-error': regForm.confirmPassword && regForm.confirmPassword !== regForm.password }"
                  placeholder="请再次输入密码"
                />
              </div>
              <p v-if="regForm.confirmPassword && regForm.confirmPassword !== regForm.password" class="field-error-tip">两次密码不一致</p>
            </div>

            <label class="agreement-row" id="label-agreement">
              <input v-model="regForm.agreementAccepted" type="checkbox" class="custom-check" />
              <span class="check-box" />
              <span class="agreement-text">
                我已阅读并同意
                <span class="gold-link">《用户协议》</span>
                和
                <span class="gold-link">《隐私政策》</span>
              </span>
            </label>

            <button id="btn-register-submit" type="submit" class="submit-btn" :disabled="loading">
              <span v-if="loading" class="btn-spinner" />
              <span v-else>注 册</span>
            </button>

            <p class="switch-tip">
              已有账号？
              <span class="switch-link" @click="activeTab = 'login'">立即登录</span>
            </p>
          </form>
        </Transition>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const authStore = useAuthStore()
const authApi = useAuthApi()
const router = useRouter()

const activeTab = ref<'login' | 'register'>('login')
const loading = ref(false)
const sendingEmail = ref(false)
const emailCooldown = ref(0)
const errorMsg = ref('')
const showPassword = ref(false)
const showRegPassword = ref(false)

// ─── Login ────────────────────────────────────────────────────────────────
const loginForm = reactive({
  account: '',
  password: '',
  remember: true,
})

async function handleLogin() {
  errorMsg.value = ''
  if (!loginForm.account || !loginForm.password) {
    errorMsg.value = '请填写账号和密码'
    return
  }
  loading.value = true
  try {
    const res = await authApi.login({
      account: loginForm.account,
      password: loginForm.password,
    })
    authStore.setToken(res.token)

    // 登录成功后立即拉取用户信息，并写入 store 持久化
    try {
      const me = await authApi.getMe()
      authStore.setUser(me)
    } catch {
      // 容错处理
    }

    await router.push('/')
  } catch (err: any) {
    errorMsg.value = err.message || '登录失败，请检查账号密码'
  } finally {
    loading.value = false
  }
}

// ─── Register（邮箱注册） ──────────────────────────────────────────────────
const regForm = reactive({
  email: '',
  emailCode: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  agreementAccepted: false,
})

/** 发送邮箱验证码 */
async function handleSendEmailCode() {
  errorMsg.value = ''
  if (!regForm.email) {
    errorMsg.value = '请先输入邮箱地址'
    return
  }
  const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailReg.test(regForm.email)) {
    errorMsg.value = '邮箱格式不正确'
    return
  }
  sendingEmail.value = true
  try {
    const res = await authApi.sendEmailCode({ email: regForm.email, scene: 'register' })
    if (res.cooldown > 0) {
      emailCooldown.value = res.cooldown
      startEmailCooldownTimer()
    }
  } catch (err: any) {
    errorMsg.value = err.message || '发送验证码失败，请稍后重试'
  } finally {
    sendingEmail.value = false
  }
}

function startEmailCooldownTimer() {
  const timer = setInterval(() => {
    emailCooldown.value -= 1
    if (emailCooldown.value <= 0) {
      clearInterval(timer)
    }
  }, 1000)
}

async function handleRegister() {
  errorMsg.value = ''
  if (!regForm.email || !regForm.emailCode || !regForm.nickname || !regForm.password) {
    errorMsg.value = '请填写所有必填项'
    return
  }
  if (regForm.password !== regForm.confirmPassword) {
    errorMsg.value = '两次输入的密码不一致'
    return
  }
  if (!regForm.agreementAccepted) {
    errorMsg.value = '请先同意用户协议'
    return
  }
  loading.value = true
  try {
    const res = await authApi.register({
      email: regForm.email,
      emailCode: regForm.emailCode,
      password: regForm.password,
      nickname: regForm.nickname,
      agreementAccepted: regForm.agreementAccepted,
    })
    authStore.setToken(res.token)

    // 注册成功后立即拉取用户信息，并写入 store 持久化
    try {
      const me = await authApi.getMe()
      authStore.setUser(me)
    } catch {
      // 容错处理
    }

    await router.push('/')
  } catch (err: any) {
    errorMsg.value = err.message || '注册失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

watch(activeTab, () => { errorMsg.value = '' })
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
.deco-card-icon {
  font-size: 28px;
  line-height: 1;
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

/* ── Tabs（flex，active 直接作用在按钮上，无 indicator 子元素） ─────────── */
.tab-bar {
  display: flex;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 28px;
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

/* ── Error Alert ────────────────────────────────────────────────────────── */
.error-alert {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 14px;
  background: rgba(239,68,68,0.08);
  border: 1px solid rgba(239,68,68,0.2);
  border-radius: 10px;
  color: #f87171;
  font-size: 13px;
  margin-bottom: 18px;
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
