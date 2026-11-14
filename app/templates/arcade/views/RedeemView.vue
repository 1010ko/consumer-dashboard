<template>
  <div class="mx-auto w-full max-w-md py-4 tab:py-8">
    <div class="card p-6">
      <div class="flex flex-col items-center text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-full bg-accent-16 text-accent">
          <UIcon name="i-lucide-gift" class="size-7" />
        </span>
        <h1 class="h-section mt-4 text-fg">{{ $t('redeem.title') }}</h1>
        <p class="sub mt-2">{{ $t('redeem.desc') }}</p>
      </div>

      <form class="mt-6" @submit.prevent="submit">
        <label class="label" for="redeem-code">{{ $t('redeem.codeLabel') }}</label>
        <input
          id="redeem-code"
          name="code"
          v-model="code"
          type="text"
          class="field font-mono uppercase tracking-wider"
          :placeholder="$t('redeem.codePlaceholder')"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
        />

        <div v-if="errorMsg" class="mt-3 flex items-start gap-2 rounded-xl bg-red-16 p-3 text-xs font-semibold leading-4 text-red-hover">
          <UIcon name="i-lucide-circle-x" class="mt-0.5 size-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <div v-if="!loggedIn" class="mt-3 flex items-start gap-2 rounded-xl bg-yellow-16 p-3 text-xs font-semibold leading-4 text-yellow">
          <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0" />
          <span>{{ $t('redeem.loginNotice') }}</span>
        </div>

        <button type="submit" class="btn btn--filled btn--lg mt-6 w-full" :disabled="submitting || !code.trim()">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ submitting ? $t('common.submitting') : loggedIn ? $t('redeem.submit') : $t('redeem.loginToRedeem') }}
        </button>
      </form>

      <NuxtLink :to="storeContext.path('/')" class="btn btn--tonal btn--lg mt-2 w-full no-underline">{{ $t('redeem.backHome') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { RedeemPageVM } from '~/composables/useRedeemPage'

const props = defineProps<{ vm: RedeemPageVM }>()
const { code, submitting, errorMsg, loggedIn, submit } = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
