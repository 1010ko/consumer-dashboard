<template>
  <div class="flex min-h-dvh flex-col bg-bg text-fg">
    <!-- blank 布局没有 arcade 顶栏：放一条商户标识条（不用 <header>：首屏内联样式会把它固定定位） -->
    <div style="background: var(--ac-header)">
      <div class="ac-container flex h-14 items-center">
        <NuxtLink :to="storeContext.path('/')" class="flex min-w-0 items-center gap-2 no-underline">
          <img
            v-if="storeLogo"
            :src="storeLogo"
            :alt="storeName"
            width="32"
            height="32"
            style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain"
            class="shrink-0 rounded-lg"
          />
          <span v-else class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style="background: var(--color-accent); color: #fff">
            <UIcon name="i-lucide-store" style="width: 18px; height: 18px" />
          </span>
          <span class="truncate text-base font-bold text-fg">{{ storeName }}</span>
        </NuxtLink>
      </div>
    </div>

    <main class="ac-container flex flex-1 flex-col items-center py-8 tab:py-12">
      <div class="ac-panel w-full max-w-[480px] p-6 tab:p-8">
        <div class="flex flex-col items-center text-center">
          <!-- 状态图标：验证中转圈，其余按结果着色 -->
          <span
            class="ac-status h-14 w-14"
            :class="{
              'ac-status--ok': state === 'success',
              'ac-status--error': state === 'failed',
              'ac-status--warn': state === 'expired',
            }"
            :style="state === 'verifying' ? 'background: #f3eef6; color: var(--color-accent)' : undefined"
          >
            <UIcon :name="iconName" :class="state === 'verifying' && 'animate-spin'" style="width: 28px; height: 28px" />
          </span>

          <h1 class="mt-4 text-xl font-bold leading-7 tab:text-2xl tab:leading-8">
            <template v-if="state === 'verifying'">{{ $t('verifyEmail.verifyingTitle') }}</template>
            <template v-else-if="state === 'success'">{{ $t('verifyEmail.successTitle') }}</template>
            <template v-else-if="state === 'expired'">{{ $t('verifyEmail.expiredTitle') }}</template>
            <template v-else>{{ $t('verifyEmail.failedTitle') }}</template>
          </h1>
          <p class="ac-muted mt-2 text-sm leading-[22px]">
            <template v-if="state === 'verifying'">{{ $t('verifyEmail.verifyingDesc') }}</template>
            <template v-else-if="state === 'success'">{{ $t('verifyEmail.successDesc') }}<template v-if="!returnTo"> {{ $t('verifyEmail.returnHint') }}</template></template>
            <template v-else-if="state === 'expired'">{{ $t('verifyEmail.expiredDesc') }}</template>
            <template v-else>{{ $t('verifyEmail.failedDesc') }}</template>
          </p>
        </div>

        <!-- 失败/过期时把后端给的 reason 原样带出来，便于自查与反馈客服 -->
        <div v-if="(state === 'failed' || state === 'expired') && errorReason" class="ac-alert ac-alert--info mt-5">
          <UIcon name="i-lucide-info" />
          <span class="break-all">{{ errorReason }}</span>
        </div>

        <!-- 重发激活邮件：过期是最常见的可自助场景 -->
        <div v-if="state === 'expired' || state === 'failed'" class="mt-5">
          <label class="ac-label" for="verify-resend-email">{{ $t('verifyEmail.resendLabel') }}</label>
          <input
            id="verify-resend-email"
            v-model="resendEmail"
            type="email"
            :placeholder="$t('verifyEmail.resendPlaceholder')"
            class="ac-input text-base tab:text-sm"
            autocomplete="email"
          />
        </div>

        <div class="mt-6 flex flex-col gap-2.5">
          <template v-if="state === 'success'">
            <NuxtLink v-if="returnTo" :to="returnTo" class="ac-btn ac-btn--primary w-full no-underline">
              {{ $t('verifyEmail.continueClaim') }}
            </NuxtLink>
            <NuxtLink :to="storeContext.path('/?auth=login')" class="ac-btn w-full no-underline" :class="returnTo ? 'ac-btn--line' : 'ac-btn--primary'">
              {{ $t('verifyEmail.gotoLogin') }}
            </NuxtLink>
            <NuxtLink :to="storeContext.path('/')" class="ac-btn ac-btn--line w-full no-underline">
              {{ $t('verifyEmail.backHome') }}
            </NuxtLink>
          </template>
          <template v-else-if="state === 'expired' || state === 'failed'">
            <button
              type="button"
              class="ac-btn ac-btn--primary w-full"
              :disabled="resending || !resendEmail"
              @click="handleResend"
            >
              <UIcon v-if="resending" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
              {{ resending ? $t('common.submitting') : $t('verifyEmail.resend') }}
            </button>
            <NuxtLink :to="storeContext.path('/')" class="ac-btn ac-btn--line w-full no-underline">
              {{ $t('verifyEmail.backHome') }}
            </NuxtLink>
          </template>
        </div>
      </div>

      <p class="mt-5 flex items-center gap-1.5 text-xs text-secondary">
        <UIcon name="i-lucide-shield-check" style="width: 14px; height: 14px" />
        {{ $t('verifyEmail.securityNote') }}
      </p>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { VerifyEmailPageVM } from '~/composables/useVerifyEmailPage'

const props = defineProps<{ vm: VerifyEmailPageVM }>()
const { storeName, storeLogo, state, errorReason, resendEmail, resending, returnTo, handleResend } = toRefs(props.vm)

const storeContext = useStoreContext()

const iconName = computed(() => {
  switch (state.value) {
    case 'verifying': return 'i-lucide-loader-circle'
    case 'success': return 'i-lucide-check'
    case 'expired': return 'i-lucide-clock'
    default: return 'i-lucide-x'
  }
})
</script>
