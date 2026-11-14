<template>
  <div class="flex justify-center py-2 tab:py-8">
    <div class="ac-panel w-full max-w-[480px] p-6 tab:p-8">
      <div class="flex flex-col items-center text-center">
        <span class="ac-status ac-status--brand h-14 w-14"><UIcon name="i-lucide-gift" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-bold leading-7 tab:text-2xl tab:leading-8">{{ $t('redeem.title') }}</h1>
        <p class="ac-muted mt-2 text-sm leading-[22px]">{{ $t('redeem.desc') }}</p>
      </div>

      <form class="mt-6" @submit.prevent="submit">
        <label class="ac-label" for="redeem-code">{{ $t('redeem.codeLabel') }}</label>
        <input
          id="redeem-code"
          name="code"
          v-model="code"
          type="text"
          class="ac-input font-mono text-base uppercase tracking-wider tab:text-sm"
          :placeholder="$t('redeem.codePlaceholder')"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
        />

        <div v-if="errorMsg" class="ac-alert ac-alert--error mt-3">
          <UIcon name="i-lucide-circle-x" />
          <span>{{ errorMsg }}</span>
        </div>

        <div v-if="!loggedIn" class="ac-alert ac-alert--warn mt-3">
          <UIcon name="i-lucide-info" />
          <span>{{ $t('redeem.loginNotice') }}</span>
        </div>

        <button type="submit" class="ac-btn ac-btn--primary mt-6 w-full" :disabled="submitting || !code.trim()">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="animate-spin" style="width: 16px; height: 16px" />
          {{ submitting ? $t('common.submitting') : loggedIn ? $t('redeem.submit') : $t('redeem.loginToRedeem') }}
        </button>
      </form>

      <NuxtLink :to="storeContext.path('/')" class="ac-btn ac-btn--line mt-2.5 w-full no-underline">{{ $t('redeem.backHome') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { RedeemPageVM } from '~/composables/useRedeemPage'

const props = defineProps<{ vm: RedeemPageVM }>()
const { code, submitting, errorMsg, loggedIn, submit } = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
