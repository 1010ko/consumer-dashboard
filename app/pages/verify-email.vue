<template>
  <div class="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-10">
    <NuxtLink :to="storeContext.path('/')" class="mb-8 inline-flex no-underline">
      <img v-if="storeLogo" :src="storeLogo" :alt="storeName" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-auto" />
      <UIcon v-else name="i-lucide-store" class="size-8" />
    </NuxtLink>

    <div class="card w-full max-w-md p-8 text-center">
      <!-- 状态图标：验证中转圈，其余按结果着色 -->
      <div
        class="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
        :class="{
          'bg-n8 text-n72': state === 'verifying',
          'bg-green-16 text-green': state === 'success',
          'bg-red-16 text-red-hover': state === 'failed',
          'bg-yellow-16 text-yellow': state === 'expired',
        }"
      >
        <UIcon
          :name="iconName"
          class="size-8"
          :class="state === 'verifying' && 'animate-spin'"
        />
      </div>

      <h1 class="h-section mt-5 text-white">
        <template v-if="state === 'verifying'">{{ $t('verifyEmail.verifyingTitle') }}</template>
        <template v-else-if="state === 'success'">{{ $t('verifyEmail.successTitle') }}</template>
        <template v-else-if="state === 'expired'">{{ $t('verifyEmail.expiredTitle') }}</template>
        <template v-else>{{ $t('verifyEmail.failedTitle') }}</template>
      </h1>
      <p class="sub mt-2">
        <template v-if="state === 'verifying'">{{ $t('verifyEmail.verifyingDesc') }}</template>
        <template v-else-if="state === 'success'">{{ $t('verifyEmail.successDesc') }}</template>
        <template v-else-if="state === 'expired'">{{ $t('verifyEmail.expiredDesc') }}</template>
        <template v-else>{{ $t('verifyEmail.failedDesc') }}</template>
      </p>

      <!-- 失败/过期时把后端给的 reason 原样带出来，便于自查与反馈客服 -->
      <div
        v-if="(state === 'failed' || state === 'expired') && errorReason"
        class="surface mt-5 p-3 text-left text-xs font-semibold text-n72"
      >
        {{ errorReason }}
      </div>

      <!-- 重发激活邮件：过期是最常见的可自助场景 -->
      <div v-if="state === 'expired' || state === 'failed'" class="mt-6 text-left">
        <label class="label" for="verify-resend-email">{{ $t('verifyEmail.resendLabel') }}</label>
        <input
          id="verify-resend-email"
          v-model="resendEmail"
          type="email"
          :placeholder="$t('verifyEmail.resendPlaceholder')"
          class="field"
          autocomplete="email"
        />
      </div>

      <!-- Actions -->
      <div class="mt-6 flex flex-col gap-2">
        <template v-if="state === 'success'">
          <NuxtLink :to="storeContext.path('/?auth=login')" class="btn btn--filled btn--lg w-full no-underline">
            {{ $t('verifyEmail.gotoLogin') }}
          </NuxtLink>
          <NuxtLink :to="storeContext.path('/')" class="btn btn--tonal btn--lg w-full no-underline">
            {{ $t('verifyEmail.backHome') }}
          </NuxtLink>
        </template>
        <template v-else-if="state === 'expired' || state === 'failed'">
          <button
            type="button"
            class="btn btn--filled btn--lg w-full"
            :disabled="resending || !resendEmail"
            @click="handleResend"
          >
            <UIcon v-if="resending" name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ resending ? $t('common.submitting') : $t('verifyEmail.resend') }}
          </button>
          <NuxtLink :to="storeContext.path('/')" class="btn btn--tonal btn--lg w-full no-underline">
            {{ $t('verifyEmail.backHome') }}
          </NuxtLink>
        </template>
      </div>
    </div>

    <p class="mt-6 flex items-center gap-1.5 text-xs font-semibold text-n56">
      <UIcon name="i-lucide-shield-check" class="size-3.5" />
      {{ $t('verifyEmail.securityNote') }}
    </p>
  </div>
</template>

<script setup lang="ts">
/**
 * 邮箱激活落地页。
 *
 * 注册后后端发的激活链接形如 <站点域名>/verify-email?token=xxx（站点域名取业务参数
 * consumer_site_base_url）。此前这个页面不存在 —— 邮件发得出去、接口也有
 * （useAuthApi.verifyEmail），点进来却是 404，整条注册激活链路断在最后一步。
 */
definePageMeta({ layout: 'blank' })

const route = useRoute()
const { t } = useI18n()
const toast = useToast()
const authApi = useAuthApi()
const storeContext = useStoreContext()
const storeName = computed(() => storeContext.storeName.value)
const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

type VerifyState = 'verifying' | 'success' | 'failed' | 'expired'

const state = ref<VerifyState>('verifying')
const errorReason = ref('')
const resendEmail = ref('')
const resending = ref(false)

const iconName = computed(() => {
  switch (state.value) {
    case 'verifying': return 'i-lucide-loader-circle'
    case 'success': return 'i-lucide-check'
    case 'expired': return 'i-lucide-clock'
    default: return 'i-lucide-x'
  }
})

/** token 失效与过期分开提示：过期可自助重发，失效（已用过/伪造）重发也没用，但仍给入口以防用户拿错链接。 */
function classifyError(err: any): VerifyState {
  // 只看 reason：message 已被 useApi 换成本地化文案，再拿它匹配 'EXPIRED' 只会永远不中
  const reason = String(err?.reason || err?.data?.reason || '').toUpperCase()
  if (reason.includes('EXPIRED')) return 'expired'
  return 'failed'
}

async function verify() {
  const token = (route.query.token as string) || ''
  if (!token) {
    state.value = 'failed'
    errorReason.value = t('verifyEmail.missingToken')
    return
  }
  try {
    await authApi.verifyEmail({ token })
    state.value = 'success'
  } catch (err: any) {
    state.value = classifyError(err)
    // 后端只返稳定 reason，useApi 已按 apiErrors.<REASON> 换成本地化文案；
    // 语言包没登记的 reason 才会回落到后端英文 message
    errorReason.value = err?.message || ''
  }
}

async function handleResend() {
  if (!resendEmail.value || resending.value) return
  resending.value = true
  try {
    await authApi.resendVerifyEmail({ email: resendEmail.value })
    toast.add({ title: t('verifyEmail.resendSent'), color: 'success', icon: 'i-lucide-mail-check' })
  } catch (err: any) {
    toast.add({ title: err?.message || t('verifyEmail.resendFailed'), color: 'error' })
  } finally {
    resending.value = false
  }
}

onMounted(() => {
  verify()
})
</script>
