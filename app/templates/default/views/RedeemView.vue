<template>
  <div class="flex justify-center py-2 desk:py-8">
    <div class="card mk-rise w-full max-w-[480px] p-6 desk:p-8">
      <div class="flex flex-col items-center text-center">
        <span class="mk-grad-badge h-14 w-14"><UIcon name="i-lucide-gift" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">{{ $t('redeem.title') }}</h1>
        <p class="mt-2 text-sm leading-[22px] text-n56">{{ $t('redeem.desc') }}</p>
      </div>

      <form class="mt-6" @submit.prevent="submit">
        <label class="label" for="redeem-code">{{ $t('redeem.codeLabel') }}</label>
        <input
          id="redeem-code"
          name="code"
          v-model="code"
          type="text"
          class="field h-11 rounded-lg font-mono uppercase tracking-wider"
          :placeholder="$t('redeem.codePlaceholder')"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
        />

        <div v-if="errorMsg" class="mk-alert mk-alert--error mt-3">
          <UIcon name="i-lucide-circle-x" />
          <span>{{ errorMsg }}</span>
        </div>

        <div v-if="!loggedIn" class="mk-alert mk-alert--warn mt-3">
          <UIcon name="i-lucide-info" />
          <span>{{ $t('redeem.loginNotice') }}</span>
        </div>

        <button type="submit" class="btn btn--filled btn--md mt-6 h-11 w-full rounded-lg" :disabled="submitting || !code.trim()">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ submitting ? $t('common.submitting') : loggedIn ? $t('redeem.submit') : $t('redeem.loginToRedeem') }}
        </button>
      </form>

      <NuxtLink :to="storeContext.path('/')" class="btn btn--outline btn--md mt-2 h-11 w-full rounded-lg no-underline">{{ $t('redeem.backHome') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { RedeemPageVM } from '~/composables/useRedeemPage'

const props = defineProps<{ vm: RedeemPageVM }>()
const { code, submitting, errorMsg, loggedIn, submit } = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
