<template>
  <div class="flex justify-center py-2 desk:py-8">
    <div class="card mk-rise w-full max-w-[480px] p-6 desk:p-8">
      <div class="flex flex-col items-center text-center">
        <span class="mk-grad-badge h-14 w-14"><UIcon name="i-lucide-search" style="width: 26px; height: 26px" /></span>
        <h1 class="mt-4 text-xl font-semibold leading-7 text-fg desk:text-2xl desk:leading-8">{{ $t('orderLookup.title') }}</h1>
        <p class="mt-2 text-sm leading-[22px] text-n56">{{ $t('orderLookup.desc') }}</p>
      </div>

      <form class="mt-6 flex flex-col gap-4" @submit.prevent="submit">
        <div>
          <label class="label" for="lookup-order-no">{{ $t('orderLookup.orderNoLabel') }}</label>
          <input
            id="lookup-order-no"
            v-model="orderNo"
            type="text"
            class="field h-11 rounded-lg font-mono"
            :placeholder="$t('orderLookup.orderNoPlaceholder')"
            autocomplete="off"
            spellcheck="false"
          />
        </div>

        <div>
          <label class="label" for="lookup-email">{{ $t('orderLookup.emailLabel') }}</label>
          <input
            id="lookup-email"
            v-model="email"
            type="email"
            class="field h-11 rounded-lg"
            :placeholder="$t('orderLookup.emailPlaceholder')"
            autocomplete="email"
          />
        </div>

        <div>
          <label class="label" for="lookup-code">{{ $t('orderLookup.codeLabel') }}</label>
          <div class="flex gap-2">
            <input
              id="lookup-code"
              v-model="code"
              type="text"
              inputmode="numeric"
              class="field h-11 min-w-0 flex-1 rounded-lg font-mono tracking-widest"
              :placeholder="$t('orderLookup.codePlaceholder')"
              autocomplete="one-time-code"
              maxlength="8"
            />
            <button type="button" class="btn btn--outline btn--md h-11 shrink-0 rounded-lg" :disabled="!canSend" @click="sendCode">
              <UIcon v-if="sending" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ cooldown > 0 ? $t('orderLookup.resendIn', { n: cooldown }) : $t('orderLookup.sendCode') }}
            </button>
          </div>
        </div>

        <div v-if="errorText" class="mk-alert mk-alert--error">
          <UIcon name="i-lucide-circle-x" />
          <span>{{ errorText }}</span>
        </div>

        <button v-if="loginRequired" type="button" class="btn btn--filled btn--md h-11 w-full rounded-lg" @click="openLogin()">
          {{ $t('orderLookup.signIn') }}
        </button>
        <button v-else type="submit" class="btn btn--filled btn--md h-11 w-full rounded-lg" :disabled="!canSubmit">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('orderLookup.submit') }}
        </button>
      </form>

      <p class="mt-4 text-center text-[13px] text-n56">{{ $t('orderLookup.memberHint') }}</p>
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
