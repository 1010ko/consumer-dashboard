<template>
  <div class="mx-auto w-full max-w-md py-4 tab:py-8">
    <div class="card p-6">
      <div class="flex flex-col items-center text-center">
        <span class="flex h-14 w-14 items-center justify-center rounded-full bg-accent-16 text-accent">
          <UIcon name="i-lucide-search" class="size-7" />
        </span>
        <h1 class="h-section mt-4 text-fg">{{ $t('orderLookup.title') }}</h1>
        <p class="sub mt-2">{{ $t('orderLookup.desc') }}</p>
      </div>

      <form class="mt-6 flex flex-col gap-4" @submit.prevent="submit">
        <div>
          <label class="label" for="lookup-order-no">{{ $t('orderLookup.orderNoLabel') }}</label>
          <input
            id="lookup-order-no"
            v-model="orderNo"
            type="text"
            class="field font-mono"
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
            class="field"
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
              class="field flex-1 font-mono tracking-widest"
              :placeholder="$t('orderLookup.codePlaceholder')"
              autocomplete="one-time-code"
              maxlength="8"
            />
            <button type="button" class="btn btn--tonal btn--md shrink-0" :disabled="!canSend" @click="sendCode">
              <UIcon v-if="sending" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ cooldown > 0 ? $t('orderLookup.resendIn', { n: cooldown }) : $t('orderLookup.sendCode') }}
            </button>
          </div>
        </div>

        <div v-if="errorText" class="flex items-start gap-2 rounded-xl bg-red-16 p-3 text-xs font-semibold leading-4 text-red-hover">
          <UIcon name="i-lucide-circle-x" class="mt-0.5 size-4 shrink-0" />
          <span>{{ errorText }}</span>
        </div>

        <button v-if="loginRequired" type="button" class="btn btn--filled btn--lg w-full" @click="openLogin()">
          {{ $t('orderLookup.signIn') }}
        </button>
        <button v-else type="submit" class="btn btn--filled btn--lg w-full" :disabled="!canSubmit">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('orderLookup.submit') }}
        </button>
      </form>

      <p class="mt-4 text-center text-xs font-semibold text-n56">{{ $t('orderLookup.memberHint') }}</p>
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
