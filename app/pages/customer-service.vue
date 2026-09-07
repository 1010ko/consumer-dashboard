<template>
  <div>
    <!-- ── Policy document mode (?doc=terms|privacy|refund|cookie) ──────── -->
    <template v-if="docKey">
      <PageHeader :title="policyDoc?.title || $t('footer.legal')" back="/">
        <template #right>
          <NuxtLink to="/customer-service" class="btn btn--tonal btn--sm no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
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
          class="text-sm leading-6 text-n72 [&_p]:mb-3 [&_h3]:text-white [&_h3]:font-bold [&_h3]:mt-4 [&_h2]:text-white [&_h2]:font-bold [&_h2]:mt-5 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-accent"
          v-html="policyDoc.content"
        />
      </article>

      <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
        <UIcon name="i-lucide-file-text" class="mb-3 size-8 text-n32" />
        <div class="text-sm font-bold text-white">{{ $t('customerService.policyUnavailable') }}</div>
        <NuxtLink to="/customer-service" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
      </div>
    </template>

    <!-- ── Help centre ─────────────────────────────────────────────────── -->
    <template v-else>
      <PageHeader :title="$t('customerService.helpCentre')" :subtitle="$t('customerService.botGreeting')" back="/" />

      <!-- Quick contact -->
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
          href="mailto:support@fulomax.com"
          class="card card--hover flex items-center gap-3 rounded-full px-5 py-3.5 no-underline"
        >
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-n8 text-white">
            <UIcon name="i-lucide-mail" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-white">{{ $t('customerService.emailUs') }}</span>
            <span class="block truncate text-xs font-semibold text-n56">support@fulomax.com</span>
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

      <div class="mt-8 grid gap-8 desk:grid-cols-[1fr_380px] desk:items-stretch">
        <!-- FAQ -->
        <section id="faq" class="card flex flex-col p-5 tab:p-6 scroll-mt-20">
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

          <div class="flex flex-1 flex-col justify-center">
            <div v-if="faqsLoading" class="flex flex-col gap-2">
              <div v-for="n in 4" :key="n" class="skeleton h-14" />
            </div>
            <FaqAccordion v-else-if="filteredFaqs.length" :key="activeFaqCategory" :items="filteredFaqs" />
            <div v-else class="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
              <UIcon name="i-lucide-search-x" class="mb-2 size-7 text-n32" />
              <div class="text-sm font-semibold text-n56">{{ $t('common.noData') }}</div>
            </div>
          </div>
        </section>

        <!-- Tickets -->
        <section class="card flex flex-col">
          <div class="flex items-center justify-between gap-3 p-5 pb-4">
            <h2 class="h-card text-white">{{ $t('customerService.myTickets') }}</h2>
            <button v-if="isLoggedIn" type="button" class="btn btn--filled btn--sm" @click="openCreateTicket">
              <UIcon name="i-lucide-plus" class="size-4" />
              {{ $t('customerService.newTicket') }}
            </button>
          </div>

          <div v-if="!isLoggedIn" class="flex flex-1 flex-col items-center justify-center px-5 pb-6 pt-2 text-center">
            <UIcon name="i-lucide-lock" class="mb-2 size-7 text-n32" />
            <div class="text-sm font-semibold text-n56">{{ $t('customerService.loginToViewTickets') }}</div>
            <button type="button" class="btn btn--tonal btn--sm mt-4" @click="openLogin()">
              {{ $t('customerService.loginNow') }}
            </button>
          </div>

          <div v-else-if="ticketsLoading" class="flex flex-1 flex-col gap-2 px-5 pb-5">
            <div v-for="n in 3" :key="n" class="skeleton h-14" />
          </div>

          <div v-else-if="tickets.length" class="divide-y divide-n8 border-t border-n8">
            <button
              v-for="tk in tickets"
              :key="tk.ticketId"
              type="button"
              class="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-n4"
              @click="openTicket(tk.ticketId)"
            >
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold tracking-tight text-white">{{ tk.subject }}</span>
                <span class="mt-0.5 block text-xs font-semibold text-n56">{{ formatDateTime(tk.createdAt) }}</span>
              </span>
              <span class="badge" :class="statusBadgeClass(tk.status)">{{ statusLabel(tk.status) }}</span>
              <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n56" />
            </button>
          </div>

          <div v-else class="flex flex-1 flex-col items-center justify-center px-5 pb-6 pt-2 text-center">
            <UIcon name="i-lucide-inbox" class="mb-2 size-7 text-n32" />
            <div class="text-sm font-bold text-white">{{ $t('customerService.noTickets') }}</div>
            <div class="mt-1 text-xs font-semibold text-n56">{{ $t('customerService.noTicketsDesc') }}</div>
            <button type="button" class="btn btn--tonal btn--sm mt-4" @click="openCreateTicket">{{ $t('customerService.newTicket') }}</button>
          </div>
        </section>
      </div>
    </template>

    <!-- Create ticket -->
    <UModal v-model:open="showCreateTicket" :title="$t('customerService.newTicket')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('customerService.ticketCategory') }}</label>
            <div class="relative">
              <select v-model="ticketForm.category" class="field appearance-none pr-10">
                <option v-for="cat in ticketCategories" :key="cat" :value="cat">{{ categoryLabel(cat) }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>
          <div>
            <label class="label">{{ $t('customerService.ticketSubject') }} <span class="text-red-hover">*</span></label>
            <input v-model="ticketForm.subject" type="text" class="field" maxlength="120" :placeholder="$t('customerService.ticketSubjectPh')" />
          </div>
          <div>
            <label class="label flex items-center gap-1.5">
              {{ $t('common.orderNo') }}
              <span class="badge badge--neutral">{{ $t('common.optional') }}</span>
            </label>
            <input v-model="ticketForm.orderNo" type="text" class="field font-mono" :placeholder="$t('customerService.ticketOrderNoPh')" />
          </div>
          <div>
            <label class="label">{{ $t('customerService.ticketDesc') }} <span class="text-red-hover">*</span></label>
            <textarea v-model="ticketForm.description" class="field field--textarea" maxlength="2000" :placeholder="$t('customerService.ticketDescPh')" />
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--tonal btn--md flex-1" @click="showCreateTicket = false">{{ $t('common.cancel') }}</button>
        <button type="button" class="btn btn--filled btn--md flex-1" :disabled="ticketSubmitting" @click="submitTicket">
          <UIcon v-if="ticketSubmitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('common.submit') }}
        </button>
      </template>
    </UModal>

    <!-- Ticket detail -->
    <UModal v-model:open="showTicketDetail" :title="$t('customerService.ticketDetail')" :ui="{ content: 'max-w-lg' }">
      <template #body>
        <div v-if="ticketDetailLoading" class="flex flex-col gap-3">
          <div class="skeleton h-6 w-2/3" />
          <div class="skeleton h-20" />
          <div class="skeleton h-24" />
        </div>

        <div v-else-if="ticketDetail" class="flex flex-col gap-4">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="badge" :class="statusBadgeClass(ticketDetail.status)">{{ statusLabel(ticketDetail.status) }}</span>
              <span v-if="ticketDetail.ticketType" class="badge badge--neutral">{{ categoryLabel(ticketDetail.ticketType) }}</span>
              <span v-if="ticketDetail.ticketNo" class="badge badge--neutral font-mono">{{ ticketDetail.ticketNo }}</span>
            </div>
            <h3 class="mt-3 text-base font-bold tracking-tight text-white">{{ ticketDetail.subject }}</h3>
            <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-n56">
              <span>{{ formatDateTime(ticketDetail.createdAt) }}</span>
              <NuxtLink
                v-if="ticketDetail.orderNo"
                :to="`/order-detail/${ticketDetail.orderNo}`"
                class="inline-flex items-center gap-1 font-mono text-n72 no-underline hover:text-accent"
              >
                <UIcon name="i-lucide-receipt" class="size-3.5" />
                {{ ticketDetail.orderNo }}
              </NuxtLink>
            </div>
          </div>

          <p class="whitespace-pre-line text-sm font-medium leading-6 text-n72">{{ ticketDetail.content }}</p>

          <div class="surface p-4">
            <div class="flex items-center gap-2 text-sm font-bold text-white">
              <UIcon name="i-lucide-message-square-reply" class="size-4 text-accent" />
              {{ $t('customerService.ticketReply') }}
              <span v-if="ticketDetail.repliedAt" class="ml-auto text-xs font-semibold text-n56">{{ formatDateTime(ticketDetail.repliedAt) }}</span>
            </div>
            <p v-if="ticketDetail.reply" class="mt-2 whitespace-pre-line text-sm font-medium leading-6 text-n72">{{ ticketDetail.reply }}</p>
            <p v-else class="mt-2 text-sm font-medium text-n56">{{ $t('customerService.noReplyYet') }}</p>
          </div>
        </div>

        <div v-else class="flex flex-col items-center justify-center py-10 text-center">
          <UIcon name="i-lucide-file-x" class="mb-2 size-8 text-n32" />
          <div class="text-sm font-semibold text-n56">{{ $t('customerService.loadTicketFailed') }}</div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="btn btn--tonal btn--md ml-auto" @click="showTicketDetail = false">{{ $t('common.close') }}</button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { FaqItem, TicketBrief, TicketDetailReply, PolicyDocReply } from '~/generated/api/consumer_bff.pb'

const { t } = useI18n()
const route = useRoute()
const ticketApi = useTicketApi()
const globalApi = useGlobalApi()
const authStore = useAuthStore()
const toast = useToast()
const { supportOpen } = useSidebar()

const isLoggedIn = computed(() => !!authStore.token)
const { openLogin } = useAuthModal()

// 弹窗内登录成功后在当前页直接拉取工单
watch(isLoggedIn, (v) => { if (v) fetchTickets() })

// ── Policy documents ──────────────────────────────────────────────────────
const POLICY_KEYS = ['terms', 'privacy', 'refund', 'cookie']
const docKey = computed(() => {
  const key = String(route.query.doc ?? '')
  return POLICY_KEYS.includes(key) ? key : ''
})
const policyDoc = ref<PolicyDocReply | null>(null)
const docLoading = ref(false)

async function fetchPolicyDoc() {
  if (!docKey.value) return
  docLoading.value = true
  policyDoc.value = null
  try {
    policyDoc.value = await globalApi.getPolicyDocument(docKey.value)
  } catch {
    policyDoc.value = null
  } finally {
    docLoading.value = false
  }
}

watch(docKey, () => fetchPolicyDoc())

// ── FAQ ───────────────────────────────────────────────────────────────────
const faqs = ref<FaqItem[]>([])
const faqsLoading = ref(true)
const activeFaqCategory = ref('')

const faqCategories = computed(() => Array.from(new Set(faqs.value.map(f => f.category).filter(Boolean))))
const filteredFaqs = computed(() =>
  activeFaqCategory.value ? faqs.value.filter(f => f.category === activeFaqCategory.value) : faqs.value,
)

function categoryLabel(cat: string): string {
  const map: Record<string, string> = {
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
  return map[cat] || cat
}

async function fetchFaqs() {
  faqsLoading.value = true
  try {
    const res = await ticketApi.getFaq()
    faqs.value = res.items ?? []
  } catch {
    // 接口失败时保留默认 FAQ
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

// ── Tickets ───────────────────────────────────────────────────────────────
const tickets = ref<TicketBrief[]>([])
const ticketsLoading = ref(false)

function statusBadgeClass(status: string): string {
  const s = (status || '').toLowerCase()
  if (s === 'replied' || s === 'resolved') return 'badge--green'
  if (s === 'closed') return 'badge--neutral'
  return 'badge--yellow'
}

function statusLabel(status: string): string {
  const s = (status || '').toLowerCase()
  if (s === 'replied' || s === 'resolved') return t('customerService.statusReplied')
  if (s === 'closed') return t('customerService.statusClosed')
  return t('customerService.statusOpen')
}

async function fetchTickets() {
  if (!isLoggedIn.value) return
  ticketsLoading.value = true
  try {
    const res = await ticketApi.listTickets()
    tickets.value = res.items ?? []
  } catch {
    tickets.value = []
  } finally {
    ticketsLoading.value = false
  }
}

// Ticket detail
const showTicketDetail = ref(false)
const ticketDetail = ref<TicketDetailReply | null>(null)
const ticketDetailLoading = ref(false)

async function openTicket(ticketId: string) {
  showTicketDetail.value = true
  ticketDetailLoading.value = true
  ticketDetail.value = null
  try {
    ticketDetail.value = await ticketApi.getTicket(ticketId)
  } catch {
    ticketDetail.value = null
  } finally {
    ticketDetailLoading.value = false
  }
}

// Create ticket
const ticketCategories = ['product', 'order', 'payment', 'cardkey', 'refund', 'other']
const showCreateTicket = ref(false)
const ticketSubmitting = ref(false)
const ticketForm = reactive({ category: 'order', subject: '', orderNo: '', description: '' })

function openCreateTicket() {
  if (!isLoggedIn.value) {
    openLogin()
    return
  }
  showCreateTicket.value = true
}

/** 提交客服工单 */
async function submitTicket() {
  if (!ticketForm.subject.trim() || !ticketForm.description.trim()) {
    toast.add({ title: t('customerService.fillRequired'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  ticketSubmitting.value = true
  try {
    await ticketApi.createTicket({
      category: ticketForm.category,
      subject: ticketForm.subject.trim(),
      description: ticketForm.description.trim(),
      priority: '',
      orderNo: ticketForm.orderNo.trim(),
    })
    toast.add({ title: t('customerService.ticketSuccessToast'), description: t('customerService.ticketSubmitted'), color: 'success', icon: 'i-lucide-circle-check' })
    showCreateTicket.value = false
    ticketForm.subject = ''
    ticketForm.orderNo = ''
    ticketForm.description = ''
    await fetchTickets()
  } catch {
    toast.add({ title: t('customerService.ticketCreateFailed'), color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    ticketSubmitting.value = false
  }
}

onMounted(() => {
  fetchPolicyDoc()
  fetchFaqs()
  fetchTickets()
})
</script>
