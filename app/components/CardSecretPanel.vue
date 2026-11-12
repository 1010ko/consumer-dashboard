<template>
  <div class="flex flex-col gap-2.5">
    <!-- 状态条：脱敏 → 显示（二次验证）；明文 → 倒计时自动回落 -->
    <div v-if="masked" class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-n4 px-3 py-2 text-xs">
      <template v-if="plainCards">
        <span class="flex items-center gap-1.5 font-semibold text-amber-400/90">
          <UIcon name="i-lucide-eye" class="size-3.5" />
          {{ $t('cardSecret.autoHide', { n: countdown }) }}
        </span>
        <button type="button" class="btn btn--ghost btn--sm" @click="hidePlain">
          <UIcon name="i-lucide-eye-off" class="size-3.5" />
          {{ $t('cardSecret.hideNow') }}
        </button>
      </template>
      <template v-else>
        <span class="flex items-center gap-1.5 font-semibold text-n56">
          <UIcon name="i-lucide-lock" class="size-3.5" />
          {{ authStore.isLoggedIn ? $t('cardSecret.maskedHint') : $t('cardSecret.maskedHintGuest') }}
        </span>
        <button v-if="!askPassword" type="button" class="btn btn--tonal btn--sm" :disabled="submitting" @click="openAsk">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-3.5 animate-spin" />
          <UIcon v-else name="i-lucide-eye" class="size-3.5" />
          {{ $t('cardSecret.show') }}
        </button>
      </template>
    </div>

    <!-- 二次验证：登录密码（不落任何存储，校验后即丢弃） -->
    <form v-if="askPassword && !plainCards" class="surface flex flex-col gap-2 rounded-xl border border-n8/60 p-3.5" @submit.prevent="submitReveal">
      <label class="text-xs font-semibold text-n56" for="card-secret-password">{{ $t('cardSecret.passwordLabel') }}</label>
      <input
        id="card-secret-password"
        ref="passwordInput"
        v-model="password"
        type="password"
        autocomplete="current-password"
        class="field"
        :placeholder="$t('cardSecret.passwordPlaceholder')"
      >
      <p v-if="errorText" class="text-xs font-semibold text-red-hover">{{ errorText }}</p>
      <div class="flex gap-2">
        <button type="button" class="btn btn--tonal btn--sm flex-1" @click="cancelAsk">{{ $t('common.cancel') }}</button>
        <button type="submit" class="btn btn--filled btn--sm flex-1 gap-1.5" :disabled="submitting || !password">
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-3.5 animate-spin" />
          {{ $t('cardSecret.confirmShow') }}
        </button>
      </div>
    </form>

    <div class="flex max-h-[60vh] flex-col gap-2.5 overflow-y-auto">
      <div
        v-for="(card, idx) in displayCards"
        :key="idx"
        class="surface flex flex-col gap-2 rounded-xl border border-n8/60 p-3.5"
      >
        <div v-if="displayCards.length > 1 || card.expiresAt" class="flex items-center justify-between text-xs font-bold text-n56">
          <span>{{ displayCards.length > 1 ? $t('cardSecret.cardTitle', { index: idx + 1 }) : '' }}</span>
          <span v-if="card.expiresAt" class="text-[11px] font-normal tabular-nums text-n40">
            {{ $t('cardSecret.expiresAt', { time: formatDateTime(card.expiresAt, false) }) }}
          </span>
        </div>
        <div v-if="card.cardNo" class="flex items-center justify-between gap-2 rounded-lg bg-n4 px-2.5 py-1.5 font-mono text-xs">
          <span class="shrink-0 text-n56">{{ $t('cardSecret.cardNo') }}:</span>
          <span class="truncate font-semibold text-fg" :class="{ 'select-all': isPlain }">{{ card.cardNo }}</span>
          <button v-if="isPlain" type="button" class="btn btn--ghost btn--icon size-6 shrink-0 text-n56 hover:text-fg" :aria-label="$t('common.copy')" @click="copy(card.cardNo)">
            <UIcon name="i-lucide-copy" class="size-3.5" />
          </button>
        </div>
        <div class="flex items-center justify-between gap-2 rounded-lg bg-n4 px-2.5 py-2 font-mono text-sm">
          <span v-if="card.cardNo" class="shrink-0 text-xs text-n56">{{ $t('cardSecret.secret') }}:</span>
          <a
            v-if="isPlain && safeHref(card.cardSecret)"
            data-testid="card-secret"
            :href="safeHref(card.cardSecret)"
            target="_blank"
            rel="noopener noreferrer"
            class="break-all font-bold text-yellow underline"
          >{{ card.cardSecret }}</a>
          <span v-else data-testid="card-secret" class="break-all font-bold" :class="isPlain ? 'select-all text-fg' : 'tracking-wider text-n48'">{{ card.cardSecret }}</span>
          <button v-if="isPlain" type="button" class="btn btn--ghost btn--icon size-7 shrink-0 text-n56 hover:text-fg" :aria-label="$t('common.copy')" @click="copy(card.cardSecret)">
            <UIcon name="i-lucide-copy" class="size-4" />
          </button>
        </div>
      </div>
    </div>

    <button v-if="isPlain && displayCards.length > 1" type="button" class="btn btn--filled btn--sm gap-1.5" @click="copyAll">
      <UIcon name="i-lucide-copy" class="size-3.5" />
      {{ $t('cardSecret.copyAll') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { CardSecretItem } from '~/generated/v1/consumer_bff.pb'
import { formatDateTime } from '~/utils/money'

/**
 * 卡密分级查看（X6）：默认展示脱敏值；点「显示」输入登录密码二次验证后展示明文，60 秒后自动
 * 回落脱敏。明文只放在组件内存里，不写 localStorage、不回传父组件。订单卡密与权益卡密共用。
 */
const props = defineProps<{
  /** GET 拿到的卡（masked=true 时为脱敏值） */
  cards: CardSecretItem[]
  /** cards 是否为脱敏值；false（已是明文 / 非发码）时不出现「显示」入口 */
  masked: boolean
  /** 二次验证取明文：调用方传入（订单 / 权益各自的 reveal 接口） */
  reveal: (password: string) => Promise<{ cards?: CardSecretItem[] }>
}>()

const PLAIN_SECONDS = 60

const { t } = useI18n()
const toast = useToast()

const plainCards = ref<CardSecretItem[] | null>(null)
const countdown = ref(0)
const askPassword = ref(false)
const password = ref('')
const submitting = ref(false)
const errorText = ref('')
const passwordInput = ref<HTMLInputElement | null>(null)
let timer: ReturnType<typeof setInterval> | null = null
/** 明文截止时刻（ms）：倒计时按截止时间现算，后台标签页节流 setInterval 也不会让明文多留。 */
let plainUntil = 0

const isPlain = computed(() => !props.masked || !!plainCards.value)
const displayCards = computed(() => plainCards.value || props.cards)

function stopTimer() {
  if (timer) clearInterval(timer)
  timer = null
}

function hidePlain() {
  stopTimer()
  plainCards.value = null
  countdown.value = 0
  plainUntil = 0
}

/** 按截止时间刷新剩余秒数，到点立即回落脱敏。 */
function tick() {
  const left = Math.ceil((plainUntil - Date.now()) / 1000)
  if (left <= 0) hidePlain()
  else countdown.value = left
}

/** 切回前台时立刻核对：后台期间已超时的明文马上隐藏，不等下一次计时器。 */
function onVisibilityChange() {
  if (document.visibilityState === 'visible' && plainCards.value) tick()
}

const authStore = useAuthStore()

async function submitGuestReveal() {
  if (submitting.value) return
  submitting.value = true
  errorText.value = ''
  try {
    const res = await props.reveal('')
    plainCards.value = res.cards || []
    plainUntil = Date.now() + PLAIN_SECONDS * 1000
    countdown.value = PLAIN_SECONDS
    stopTimer()
    timer = setInterval(tick, 1000)
  } catch (err: any) {
    toast.add({ title: err?.message || t('common.networkError'), color: 'error' })
  } finally {
    submitting.value = false
  }
}

function openAsk() {
  // 游客无登录密码，以已验签且匹配订单归属的游客 Token 授权直接查看；会员仍须密码二次验证
  if (!authStore.isLoggedIn) {
    submitGuestReveal()
    return
  }
  askPassword.value = true
  errorText.value = ''
  nextTick(() => passwordInput.value?.focus())
}

function cancelAsk() {
  askPassword.value = false
  password.value = ''
  errorText.value = ''
}

async function submitReveal() {
  if (!password.value || submitting.value) return
  submitting.value = true
  errorText.value = ''
  try {
    const res = await props.reveal(password.value)
    plainCards.value = res.cards || []
    askPassword.value = false
    plainUntil = Date.now() + PLAIN_SECONDS * 1000
    countdown.value = PLAIN_SECONDS
    stopTimer()
    timer = setInterval(tick, 1000)
  } catch (err: any) {
    errorText.value = err?.message || t('common.networkError')
  } finally {
    password.value = ''
    submitting.value = false
  }
}

// 数据源换了（切换到另一张卡 / 重新拉取）立即回到脱敏态。
watch(() => props.cards, hidePlain)
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onBeforeUnmount(() => {
  stopTimer()
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

function safeHref(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

async function copy(text: string) {
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.top = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (!ok) throw new Error('execCommand copy failed')
    }
    toast.add({ title: t('common.copied'), color: 'success', icon: 'i-lucide-circle-check' })
  } catch {
    toast.add({ title: t('common.copyFailed'), color: 'error' })
  }
}

function copyAll() {
  const lines = displayCards.value.map((c, i) => {
    const prefix = `[${i + 1}] `
    return c.cardNo ? `${prefix}${t('cardSecret.cardNo')}: ${c.cardNo}  ${t('cardSecret.secret')}: ${c.cardSecret}` : `${prefix}${c.cardSecret}`
  })
  copy(lines.join('\n'))
}
</script>
