<template>
  <div>
    <template v-if="docKey">
      <PageHeader :title="policyDoc?.title || $t('footer.legal')" back="/">
        <template #right>
          <NuxtLink :to="storeContext.path('/customer-service')" class="btn btn--tonal btn--sm no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
        </template>
      </PageHeader>

      <div v-if="docLoading" class="card p-5 tab:p-8">
        <div class="skeleton mb-4 h-7 w-48" />
        <div class="skeleton mb-2 h-4 w-full" />
        <div class="skeleton mb-2 h-4 w-11/12" />
        <div class="skeleton h-4 w-2/3" />
      </div>

      <article v-else-if="policyDoc" class="card p-5 tab:p-8">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <h2 class="h-section text-white">{{ policyDoc.title }}</h2>
          <span v-if="policyDoc.version" class="badge badge--neutral">{{ $t('customerService.version') }} {{ policyDoc.version }}</span>
        </div>
        <div
          class="text-sm leading-6 text-n72 [&_p]:mb-3 [&_h3]:text-white [&_h3]:font-bold [&_h3]:mt-4 [&_h2]:text-white [&_h2]:font-bold [&_h2]:mt-5 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-accent [&_strong]:text-white [&_strong]:font-semibold [&_hr]:my-6 [&_hr]:border-white/10 [&_li]:mb-1.5"
          v-html="policyDoc.content"
        />
      </article>

      <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
        <UIcon name="i-lucide-file-text" class="mb-3 size-8 text-n32" />
        <div class="text-sm font-bold text-white">{{ $t('customerService.policyUnavailable') }}</div>
        <NuxtLink :to="storeContext.path('/customer-service')" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
      </div>
    </template>

    <template v-else>
      <PageHeader :title="$t('customerService.helpCentre')" :subtitle="$t('customerService.botGreeting')" back="/" />

      <div class="grid gap-3 tab:grid-cols-3">
        <button
          type="button"
          class="card card--hover flex items-center gap-3 rounded-full px-5 py-3.5 text-left"
          @click="supportOpen = true"
        >
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-16 text-accent">
            <UIcon name="i-lucide-message-circle" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-white">{{ $t('customerService.liveChat') }}</span>
            <span class="block truncate text-xs font-semibold text-n56">{{ $t('customerService.liveChatDesc') }}</span>
          </span>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-n56" />
        </button>

        <a
          :href="`mailto:${supportEmail}`"
          class="card card--hover flex items-center gap-3 rounded-full px-5 py-3.5 no-underline"
        >
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-n8 text-white">
            <UIcon name="i-lucide-mail" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-white">{{ $t('customerService.emailUs') }}</span>
            <span class="block truncate text-xs font-semibold text-n56">{{ supportEmail }}</span>
          </span>
          <UIcon name="i-lucide-arrow-up-right" class="size-4 text-n56" />
        </a>

        <a
          href="#faq"
          class="card card--hover flex items-center gap-3 rounded-full px-5 py-3.5 no-underline"
        >
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-n8 text-white">
            <UIcon name="i-lucide-circle-help" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-white">{{ $t('customerService.faqTitle') }}</span>
            <span class="block truncate text-xs font-semibold text-n56">{{ $t('customerService.faqDesc') }}</span>
          </span>
          <UIcon name="i-lucide-chevron-down" class="size-4 text-n56" />
        </a>
      </div>

      <section id="faq" class="card mt-8 p-5 tab:p-6 scroll-mt-20">
        <div class="mb-4">
          <h2 class="h-card text-white">{{ $t('customerService.faqTitle') }}</h2>
          <p class="mt-1 text-xs font-semibold text-n56">{{ $t('customerService.faqDesc') }}</p>
        </div>

        <div class="no-scrollbar -mx-2 mb-4 overflow-x-auto px-2">
          <div class="tabs">
            <button
              class="tab shrink-0"
              :class="{ 'tab--active': activeFaqCategory === '' }"
              @click="activeFaqCategory = ''"
            >
              {{ $t('common.all') }}
            </button>
            <button
              v-for="cat in faqCategories"
              :key="cat"
              class="tab shrink-0"
              :class="{ 'tab--active': activeFaqCategory === cat }"
              @click="activeFaqCategory = cat"
            >
              {{ categoryLabel(cat) }}
            </button>
          </div>
        </div>

        <div v-if="faqsLoading" class="flex flex-col gap-2">
          <div v-for="n in 4" :key="n" class="skeleton h-14" />
        </div>
        <FaqAccordion v-else-if="filteredFaqs.length" :key="activeFaqCategory" :items="filteredFaqs" />
        <div v-else class="flex flex-col items-center justify-center px-4 py-8 text-center">
          <UIcon name="i-lucide-search-x" class="mb-2 size-7 text-n32" />
          <div class="text-sm font-semibold text-n56">{{ $t('common.noData') }}</div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { FaqItem, PolicyDocReply } from '~/generated/api/consumer_bff.pb'
import { getFallbackPolicy } from '~/data/policies'

const { t, locale } = useI18n()
const route = useRoute()
const faqApi = useFaqApi()
const globalApi = useGlobalApi()
const { supportOpen } = useSidebar()
const storeContext = useStoreContext()
const supportEmail = computed(() => storeContext.store.value?.customerServiceEmail || 'support@giftumo.com')

const POLICY_KEYS = ['terms', 'privacy', 'refund', 'cookie']
const docKey = computed(() => {
  const key = String(route.query.doc ?? '')
  return POLICY_KEYS.includes(key) ? key : ''
})
const policyDoc = ref<PolicyDocReply | null>(docKey.value ? getFallbackPolicy(docKey.value, locale.value) : null)
const docLoading = ref(false)

async function fetchPolicyDoc() {
  if (!docKey.value) {
    policyDoc.value = null
    return
  }
  const fallback = getFallbackPolicy(docKey.value, locale.value)
  if (!policyDoc.value) {
    policyDoc.value = fallback
  }
  docLoading.value = !policyDoc.value
  try {
    const res = await globalApi.getPolicyDocument(docKey.value)
    if (res && res.content) {
      policyDoc.value = res
    } else if (fallback) {
      policyDoc.value = fallback
    }
  } catch {
    if (!policyDoc.value) {
      policyDoc.value = fallback
    }
  } finally {
    docLoading.value = false
  }
}

watch(docKey, fetchPolicyDoc)

const faqs = ref<FaqItem[]>([])
const faqsLoading = ref(true)
const activeFaqCategory = ref('')

const faqCategories = computed(() => Array.from(new Set(faqs.value.map(f => f.category).filter(Boolean))))
const filteredFaqs = computed(() =>
  activeFaqCategory.value ? faqs.value.filter(f => f.category === activeFaqCategory.value) : faqs.value,
)

function categoryLabel(cat: string): string {
  const labels: Record<string, string> = {
    order: t('customerService.quickOrderQuery'),
    payment: t('customerService.quickPaymentProblem'),
    card: t('customerService.quickCardProblem'),
    cardkey: t('customerService.quickCardProblem'),
    refund: t('customerService.quickRefundQuery'),
    'after-sale': t('customerService.quickRefundQuery'),
    account: t('customerService.quickAccountProblem'),
    product: t('customerService.catProduct'),
    other: t('customerService.catOther'),
  }
  return labels[cat] || cat
}

async function fetchFaqs() {
  faqsLoading.value = true
  try {
    const res = await faqApi.getFaq()
    faqs.value = res.items ?? []
  } catch {
    faqs.value = [
      { question: t('customerService.faq1Q'), answer: t('customerService.faq1A'), category: 'card' },
      { question: t('customerService.faq2Q'), answer: t('customerService.faq2A'), category: 'payment' },
      { question: t('customerService.faq3Q'), answer: t('customerService.faq3A'), category: 'card' },
      { question: t('customerService.faq4Q'), answer: t('customerService.faq4A'), category: 'after-sale' },
    ]
  } finally {
    faqsLoading.value = false
  }
}

onMounted(() => {
  fetchPolicyDoc()
  fetchFaqs()
})
</script>
