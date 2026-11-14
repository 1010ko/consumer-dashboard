<template>
  <div class="flex justify-center py-2 tab:py-8">
    <!-- 对应 Codashop 的「查询交易」：白卡居中，单号 + 邮箱 + 验证码 -->
    <div class="ac-panel w-full max-w-[480px] p-6 tab:p-8">
      <div class="flex flex-col items-center text-center">
        <span class="ac-status ac-status--brand h-14 w-14"><UIcon name="i-lucide-search" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-bold leading-7 tab:text-2xl tab:leading-8">{{ $t('orderLookup.title') }}</h1>
        <p class="ac-muted mt-2 text-sm leading-[22px]">{{ $t('orderLookup.desc') }}</p>
      </div>

      <form class="mt-6 flex flex-col gap-4" @submit.prevent="submit">
        <div>
          <label class="ac-label" for="lookup-order-no">{{ $t('orderLookup.orderNoLabel') }}</label>
          <input
            id="lookup-order-no"
            v-model="orderNo"
            type="text"
            class="ac-input font-mono text-base tab:text-sm"
            :placeholder="$t('orderLookup.orderNoPlaceholder')"
            autocomplete="off"
            spellcheck="false"
          />
        </div>

        <div>
          <label class="ac-label" for="lookup-email">{{ $t('orderLookup.emailLabel') }}</label>
          <input
            id="lookup-email"
            v-model="email"
            type="email"
            class="ac-input text-base tab:text-sm"
            :placeholder="$t('orderLookup.emailPlaceholder')"
            autocomplete="email"
          />
        </div>

        <div>
          <label class="ac-label" for="lookup-code">{{ $t('orderLookup.codeLabel') }}</label>
          <div class="flex gap-2">
            <input
              id="lookup-code"
              v-model="code"
              type="text"
              inputmode="numeric"
              class="ac-input min-w-0 flex-1 font-mono text-base tracking-widest tab:text-sm"
              :placeholder="$t('orderLookup.codePlaceholder')"
              autocomplete="one-time-code"
              maxlength="8"
            />
            <button type="button" class="ac-btn ac-btn--line h-12 shrink-0 px-4" :disabled="!canSend" @click="sendCode">
              <UIcon v-if="sending" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
              {{ cooldown > 0 ? $t('orderLookup.resendIn', { n: cooldown }) : $t('orderLookup.sendCode') }}
            </button>
          </div>
        </div>

        <div v-if="errorText" class="ac-alert ac-alert--error">
          <UIcon name="i-lucide-circle-x" />
          <span>{{ errorText }}</span>
        </div>

        <button v-if="loginRequired" type="button" class="ac-btn ac-btn--primary w-full" @click="openLogin()">
          {{ $t('orderLookup.signIn') }}
        </button>
        <button v-else type="submit" class="ac-btn ac-btn--primary w-full" :disabled="!canSubmit">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          {{ $t('orderLookup.submit') }}
        </button>
      </form>

      <p class="ac-muted mt-4 text-center text-[13px]">{{ $t('orderLookup.memberHint') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { OrderLookupPageVM } from '~/composables/useOrderLookupPage'

const props = defineProps<{ vm: OrderLookupPageVM }>()
const {
  orderNo, email, code, sending, submitting, cooldown, errorText, loginRequired,
  canSend, canSubmit, sendCode, submit, openLogin,
} = toRefs(props.vm)
</script>
