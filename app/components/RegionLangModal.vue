<template>
  <UModal v-model:open="isOpen" :title="$t('modal.regionLangTitle')" :ui="{ content: 'max-w-lg' }">
    <template #body>
      <div class="tabs mb-4 w-full">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="tab flex-1"
          :class="{ 'tab--active': activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="loading" class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div v-for="n in 4" :key="n" class="skeleton h-16 rounded-xl" />
      </div>

      <!-- Region Sites -->
      <div v-else-if="activeTab === 'region'">
        <div v-if="regions.length" class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            v-for="r in regions"
            :key="r.code"
            type="button"
            class="group flex items-center justify-between rounded-xl p-3.5 ring-1 ring-inset transition-all text-left"
            :class="isCurrentRegion(r)
              ? 'bg-accent-16 ring-accent-56 cursor-default'
              : 'bg-n4 ring-n8 hover:bg-n8 hover:ring-n16 cursor-pointer'"
            @click="handleRegionClick(r)"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="text-2xl leading-none shrink-0">{{ r.flag }}</span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-sm font-bold text-fg truncate">{{ r.name }}</span>
                  <span
                    v-if="isCurrentRegion(r)"
                    class="badge badge--success text-[10px] py-0.5 px-1.5 font-semibold"
                  >
                    {{ $t('modal.currentSite') }}
                  </span>
                </div>
                <div class="text-xs text-n56 mt-0.5 font-medium">
                  {{ r.currency }} · {{ r.code }}
                </div>
              </div>
            </div>

            <!-- External Link Icon for other regional sites -->
            <UIcon
              v-if="!isCurrentRegion(r)"
              name="i-lucide-arrow-up-right"
              class="size-4 shrink-0 text-n48 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-n72"
            />
          </button>
        </div>
        <div v-else class="py-10 text-center text-sm font-semibold text-n56">{{ $t('modal.noRegions') }}</div>
      </div>

      <!-- Language -->
      <div v-else class="flex flex-col gap-2">
        <div v-if="regionLangStore.languageLoadFailed" role="alert" class="card p-4 text-sm">
          <p>{{ $t('common.networkError') }}</p>
          <button type="button" class="btn btn--tonal btn--sm mt-3" @click="fetchGlobalData">
            {{ $t('common.retry') }}
          </button>
        </div>
        <template v-if="languages.length">
          <button
            v-for="lang in languages"
            :key="lang.code"
            class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 ring-inset transition-colors"
            :class="selectedLang === lang.code ? 'bg-accent-16 ring-accent-56' : 'bg-n4 ring-n8 hover:bg-n8'"
            @click="selectedLang = lang.code"
          >
            <span class="text-xl leading-none">{{ lang.flag }}</span>
            <span class="flex-1 text-sm font-bold" :class="selectedLang === lang.code ? 'text-accent' : 'text-fg'">{{ lang.nativeName || lang.name }}</span>
            <span class="badge badge--neutral">{{ lang.code }}</span>
          </button>
        </template>
        <div v-else class="py-10 text-center text-sm font-semibold text-n56">{{ $t('modal.noLanguages') }}</div>
      </div>
    </template>

    <template #footer>
      <button class="btn btn--tonal btn--md flex-1" @click="isOpen = false">{{ $t('common.cancel') }}</button>
      <button
        v-if="activeTab === 'language'"
        class="btn btn--filled btn--md flex-1"
        :disabled="!languages.length"
        @click="confirmLanguage"
      >
        {{ $t('common.confirm') }}
      </button>
    </template>
  </UModal>

  <!-- 二次确认跳转站点弹窗 -->
  <UModal v-model:open="showSwitchConfirm" :title="$t('modal.switchSiteTitle')" :ui="{ content: 'max-w-md' }">
    <template #body>
      <div class="flex flex-col gap-3 py-1">
        <div class="flex items-center gap-3 rounded-xl bg-n4 p-3 border border-n8">
          <span class="text-3xl leading-none shrink-0">{{ targetRegion?.flag }}</span>
          <div>
            <div class="font-bold text-fg text-base">{{ targetRegion?.name }}</div>
            <div class="text-xs text-n56 mt-0.5">
              {{ $t('modal.siteCurrencyHint', { currency: targetRegion?.currency || '' }) }}
            </div>
          </div>
        </div>
        <p class="text-sm text-n64 leading-relaxed">
          {{ $t('modal.switchSitePrompt', { name: targetRegion?.name || '' }) }}
        </p>
      </div>
    </template>
    <template #footer>
      <button class="btn btn--tonal btn--md flex-1" @click="showSwitchConfirm = false">
        {{ $t('common.cancel') }}
      </button>
      <a
        v-if="targetUrl"
        :href="switchUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--filled btn--md flex-1 gap-1.5 no-underline justify-center inline-flex items-center"
        @click="onGoToSite"
      >
        <UIcon name="i-lucide-arrow-up-right" class="size-4" />
        {{ $t('modal.confirmGoToSite') }}
      </a>
      <button
        v-else
        type="button"
        class="btn btn--filled btn--md flex-1 gap-1.5"
        @click="executeSiteSwitch"
      >
        <UIcon name="i-lucide-arrow-up-right" class="size-4" />
        {{ $t('modal.confirmGoToSite') }}
      </button>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { RegionOption } from '~/utils/regionDetect'
import { normalizeLocale } from '~/stores/regionLang'
import { regionSwitchUrl } from '~/utils/sso'

const emit = defineEmits<{
  close: []
  confirm: [data: { region: string; flag: string; lang: string }]
}>()

const { t, locale, setLocale } = useI18n()
const regionLangStore = useRegionLangStore()
const authStore = useAuthStore()
const toast = useToast()
// 必须在 setup 顶层取：useAppShell 内部会调 useI18n 等 composable，
// 放到 confirmLanguage 里 await setLocale 之后再调会抛错并被吞掉，导致切换语言后分类等数据不刷新
const { refreshAll } = useAppShell()

// Control open state
const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

const activeTab = ref<'region' | 'language'>('region')
const loading = ref(true)

const tabs = computed(() => [
  { key: 'region' as const, label: t('modal.regionTab') },
  { key: 'language' as const, label: t('modal.langTab') },
])

const currentRegionCode = computed(() => regionLangStore.region)
const selectedLang = ref(normalizeLocale(regionLangStore.lang || (locale.value as string) || 'zh-CN'))

const regions = ref<RegionOption[]>([])
const languages = ref<{ code: string; name?: string; nativeName?: string; flag: string }[]>([])

// 站点跳转二次确认
const showSwitchConfirm = ref(false)
const targetRegion = ref<RegionOption | null>(null)

function isCurrentRegion(r: RegionOption) {
  return r.code.toUpperCase() === currentRegionCode.value.toUpperCase()
}

async function fetchGlobalData() {
  loading.value = true
  try {
    await regionLangStore.fetchAndInitRegions()
    regions.value = [...regionLangStore.availableRegions]
    languages.value = [...regionLangStore.availableLanguages]

    const currentTargetLang = selectedLang.value || regionLangStore.lang
    const matchedLang = languages.value.find(l => l.code === currentTargetLang)
    if (matchedLang) {
      selectedLang.value = matchedLang.code
    } else if (languages.value.length > 0) {
      selectedLang.value = languages.value[0]!.code
    }
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchGlobalData()
})

// 点击地区：若为当前站点提示已在当前站点；若为其它站点，弹出二次跳转确认
function handleRegionClick(r: RegionOption) {
  if (isCurrentRegion(r)) {
    toast.add({
      title: t('modal.alreadyOnCurrentSite'),
      color: 'neutral',
      icon: 'i-lucide-info',
    })
    return
  }
  targetRegion.value = r
  showSwitchConfirm.value = true
}

function normalizeUrl(url?: string): string {
  const trimmed = (url || '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('//')) return `https:${trimmed}`
  if (trimmed.startsWith('/')) return trimmed
  return `https://${trimmed}`
}

const targetUrl = computed(() => normalizeUrl(targetRegion.value?.canonicalBaseUrl))
// 已登录：经目标商城的单点登录入口打开，账户中心有登录状态即落地已登录（见 utils/sso）
const switchUrl = computed(() => targetUrl.value ? regionSwitchUrl(targetUrl.value, authStore.isLoggedIn) : '')

function onGoToSite() {
  showSwitchConfirm.value = false
  isOpen.value = false
}

// 确认跳转站点（新标签页打开）
function executeSiteSwitch() {
  if (!targetUrl.value) {
    toast.add({
      title: t('modal.noSiteUrl'),
      color: 'warning',
      icon: 'i-lucide-alert-triangle',
    })
    showSwitchConfirm.value = false
    return
  }

  showSwitchConfirm.value = false
  isOpen.value = false

  if (import.meta.client) {
    window.open(switchUrl.value, '_blank', 'noopener,noreferrer')
  }
}

// 确认切换语言
const confirmLanguage = async () => {
  const normLang = normalizeLocale(selectedLang.value)
  regionLangStore.setRegionAndLang({
    lang: normLang,
  })

  // 切换 Nuxt i18n 语言
  try {
    await setLocale(normLang as any)
  } catch (e) {
    console.error('Failed to switch locale', e)
  }

  // 刷新全站数据
  try {
    await Promise.all([
      refreshNuxtData(),
      refreshAll().catch(() => {}),
    ])
  } catch {}

  isOpen.value = false
  emit('confirm', {
    region: regionLangStore.region,
    flag: regionLangStore.flag,
    lang: normLang,
  })
}
</script>
