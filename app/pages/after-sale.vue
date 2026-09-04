<template>
  <div>
    <PageHeader :title="$t('afterSale.title')" :subtitle="$t('afterSale.subTitle')" back="/orders">
      <template #right>
        <button v-if="!showForm" class="btn btn--filled btn--sm" @click="showForm = true">
          <UIcon name="i-lucide-plus" class="size-4" />
          {{ $t('afterSale.newRequest') }}
        </button>
      </template>
    </PageHeader>

    <div class="grid gap-4 desk:grid-cols-[1fr_360px]">
      <!-- ── Left: form ─────────────────────────────────────────────────── -->
      <div class="flex flex-col gap-4">
        <div v-if="loadingOrder" class="flex flex-col gap-4">
          <div class="skeleton h-24" />
          <div class="skeleton h-80" />
        </div>

        <template v-else-if="showForm">
          <!-- Linked order -->
          <section class="card p-5">
            <h2 class="h-card mb-4 text-white">{{ $t('afterSale.linkedOrder') }}</h2>

            <div v-if="!preSelectedOrderId || !selectedOrder" class="mb-3">
              <label class="label">{{ $t('afterSale.selectOrder') }} <span class="text-accent">*</span></label>
              <select v-model="form.orderId" class="field">
                <option value="" disabled>{{ $t('afterSale.selectOrderPlaceholder') }}</option>
                <option v-for="o in eligibleOrderSelectItems" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <p v-if="!eligibleOrderSelectItems.length" class="mt-1.5 text-xs font-semibold text-n56">{{ $t('afterSale.noEligibleOrders') }}</p>
            </div>

            <div v-if="selectedOrder" class="surface flex items-center gap-3 p-3">
              <div class="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-n8">
                <img v-if="selectedOrder.items?.[0]?.image" :src="selectedOrder.items[0].image" alt="" class="h-full w-full object-cover" />
                <div v-else class="flex h-full w-full items-center justify-center text-n32"><UIcon name="i-lucide-package" class="size-5" /></div>
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-bold text-white">{{ selectedOrder.items?.[0]?.name || $t('common.details') }}</div>
                <div class="mt-0.5 text-xs font-semibold text-n56 tabular-nums">{{ selectedOrder.orderNo }}</div>
              </div>
              <div class="shrink-0 text-right">
                <div class="text-sm font-extrabold text-white tabular-nums">{{ formatMoney(Math.round((selectedOrder.totalAmount || 0) * 100), 'USD') }}</div>
                <span class="badge badge--neutral mt-1">{{ getStatusText(selectedOrder.status) }}</span>
              </div>
            </div>
          </section>

          <!-- Details -->
          <section class="card flex flex-col gap-5 p-5">
            <h2 class="h-card text-white">{{ $t('afterSale.afterSaleInfo') }}</h2>

            <div>
              <label class="label">{{ $t('afterSale.type') }} <span class="text-accent">*</span></label>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="tItem in afterSaleTypes"
                  :key="tItem.key"
                  type="button"
                  class="flex items-center gap-3 rounded-xl p-3 text-left ring-1 ring-inset transition-colors"
                  :class="form.type === tItem.key ? 'bg-accent-16 ring-accent-56 text-accent' : 'bg-n4 ring-n8 text-white hover:bg-n8'"
                  @click="form.type = tItem.key"
                >
                  <UIcon :name="tItem.icon" class="size-5 shrink-0" />
                  <span class="text-sm font-bold">{{ tItem.label }}</span>
                </button>
              </div>
            </div>

            <div>
              <label class="label">{{ $t('afterSale.reason') }} <span class="text-accent">*</span></label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="r in disputeReasons"
                  :key="r.key"
                  type="button"
                  class="chip"
                  :class="{ 'chip--active': form.reason === r.key }"
                  @click="form.reason = r.key"
                >
                  {{ r.label }}
                </button>
              </div>
            </div>

            <div>
              <label class="label">{{ $t('afterSale.desc') }} <span class="text-accent">*</span></label>
              <textarea
                v-model="form.desc"
                rows="4"
                maxlength="500"
                :placeholder="$t('afterSale.descPlaceholder')"
                class="field field--textarea"
              />
              <div class="mt-1.5 text-right text-xs font-semibold tabular-nums" :class="form.desc.length > 480 ? 'text-red-hover' : 'text-n56'">
                {{ form.desc.length }} / 500
              </div>
            </div>

            <div>
              <label class="label">
                {{ $t('afterSale.uploadEvidence') }}
                <span class="font-semibold text-n32">· {{ $t('common.optional') }}</span>
              </label>
              <input ref="fileInputRef" type="file" multiple accept="image/*" class="hidden" @change="handleFileUpload" />

              <button
                type="button"
                class="w-full rounded-xl border border-dashed p-6 text-center transition-colors"
                :class="form.evidenceUploading ? 'border-accent-56 bg-accent-16' : 'border-n16 bg-n2 hover:bg-n4'"
                :disabled="form.evidenceUploading"
                @click="fileInputRef?.click()"
              >
                <template v-if="form.evidenceUploading">
                  <UIcon name="i-lucide-loader-circle" class="mx-auto size-6 animate-spin text-accent" />
                  <div class="mt-2 text-xs font-bold text-accent">{{ $t('afterSale.uploading') }}</div>
                </template>
                <template v-else-if="form.evidenceFileIds.length">
                  <UIcon name="i-lucide-circle-check" class="mx-auto size-6 text-green" />
                  <div class="mt-2 text-xs font-bold text-white">{{ $t('afterSale.uploadedCount', { count: form.evidenceFileIds.length }) }}</div>
                  <div class="mt-0.5 text-xs font-semibold text-n56">{{ $t('afterSale.clickToAddMore') }}</div>
                </template>
                <template v-else>
                  <UIcon name="i-lucide-upload" class="mx-auto size-6 text-n56" />
                  <div class="mt-2 text-xs font-bold text-n72">{{ $t('afterSale.clickToUpload') }}</div>
                  <div class="mt-0.5 text-xs font-semibold text-n32">{{ $t('afterSale.uploadTip') }}</div>
                </template>
              </button>

              <div v-if="uploadedFileNames.length" class="mt-2 flex flex-wrap gap-2">
                <span v-for="(name, idx) in uploadedFileNames" :key="idx" class="badge badge--neutral h-7 gap-1.5 pl-2 pr-1">
                  <UIcon name="i-lucide-image" class="size-3.5" />
                  <span class="max-w-32 truncate">{{ name }}</span>
                  <button type="button" class="flex size-5 items-center justify-center rounded text-n56 hover:bg-n12 hover:text-white" @click.stop="removeFile(idx)">
                    <UIcon name="i-lucide-x" class="size-3" />
                  </button>
                </span>
              </div>
            </div>
          </section>

          <!-- Actions -->
          <div class="flex flex-col-reverse gap-2 tab:flex-row tab:justify-end">
            <button class="btn btn--ghost btn--lg" @click="navigateTo('/orders')">{{ $t('afterSale.cancelBackOrders') }}</button>
            <button class="btn btn--filled btn--lg w-full tab:w-auto" :disabled="!canSubmit || submitting" @click="submitAfterSale">
              <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
              {{ submitting ? $t('afterSale.submitting') : $t('afterSale.submitBtn') }}
            </button>
          </div>
        </template>

        <!-- Form hidden: show requests list as main content -->
        <section v-else class="card">
          <div class="flex items-center justify-between border-b border-n8 px-5 py-4">
            <h2 class="h-card text-white">{{ $t('afterSale.myRequests') }}</h2>
            <span class="badge badge--neutral">{{ afterSales.length }}</span>
          </div>
          <AfterSaleList :items="afterSales" :loading="loadingAfterSales" />
        </section>
      </div>

      <!-- ── Right: notices + history ───────────────────────────────────── -->
      <aside class="flex flex-col gap-4 desk:sticky desk:top-20 desk:self-start">
        <section class="card p-5">
          <div class="mb-3 flex items-center gap-2">
            <span class="flex size-9 items-center justify-center rounded-lg bg-accent-16 text-accent"><UIcon name="i-lucide-shield-check" class="size-4" /></span>
            <h3 class="text-sm font-bold text-white">{{ $t('afterSale.title') }}</h3>
          </div>
          <ul class="flex flex-col gap-2 text-sm font-medium leading-5 text-n72">
            <li class="flex gap-2"><UIcon name="i-lucide-clock" class="mt-0.5 size-4 shrink-0 text-n56" />{{ $t('afterSale.notice1') }}</li>
            <li class="flex gap-2"><UIcon name="i-lucide-headset" class="mt-0.5 size-4 shrink-0 text-n56" />{{ $t('afterSale.notice2') }}</li>
          </ul>
        </section>

        <section v-if="showForm" class="card">
          <div class="flex items-center justify-between border-b border-n8 px-5 py-4">
            <h3 class="text-sm font-bold text-white">{{ $t('afterSale.myRequests') }}</h3>
            <span class="badge badge--neutral">{{ afterSales.length }}</span>
          </div>
          <AfterSaleList :items="afterSales" :loading="loadingAfterSales" compact />
        </section>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineComponent, h } from 'vue'
import type { AfterSaleReply } from '~/generated/api/consumer_bff.pb'
import { formatMoney, formatDateTime } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const route = useRoute()
const toast = useToast()
const orderApi = useOrderApi()
const afterSaleApi = useAfterSaleApi()

const preSelectedOrderId = computed(() => (route.query.orderId as string) || (route.query.afterSaleOrderId as string) || '')

const loadingOrder = ref(true)
const submitting = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const showForm = ref(true)

const allOrders = ref<any[]>([])
const uploadedFileNames = ref<string[]>([])

const afterSales = ref<AfterSaleReply[]>([])
const loadingAfterSales = ref(true)

const form = reactive({
  orderId: '',
  type: 'refund',
  reason: 'card_invalid',
  desc: '',
  evidenceFileIds: [] as string[],
  evidenceUploading: false,
})

const afterSaleTypes = computed(() => [
  { key: 'refund', icon: 'i-lucide-banknote', label: t('afterSale.typeRefund') },
  { key: 'dispute', icon: 'i-lucide-scale', label: t('afterSale.typeDispute') },
])

const disputeReasons = computed(() => [
  { key: 'card_invalid', label: t('afterSale.reasonCardInvalid') },
  { key: 'wrong_product', label: t('afterSale.reasonWrongProduct') },
  { key: 'amount_error', label: t('afterSale.reasonAmountError') },
  { key: 'other', label: t('afterSale.reasonOther') },
])

const eligibleOrders = computed(() =>
  allOrders.value.filter(o => ['completed', 'delivered', 'shipped', 'paid'].includes(o.status))
)

const eligibleOrderSelectItems = computed(() =>
  eligibleOrders.value.map(o => ({
    label: `${o.orderNo} — ${o.items?.[0]?.name ?? ''} — ${formatMoney(Math.round((o.totalAmount || 0) * 100), 'USD')}`,
    value: o.orderId,
  }))
)

const selectedOrder = computed(() => {
  if (!form.orderId) return null
  return allOrders.value.find(o => o.orderId === form.orderId || o.orderNo === form.orderId) ?? null
})

const canSubmit = computed(() =>
  !!form.orderId && !!form.type && !!form.reason && form.desc.trim().length >= 5 && !form.evidenceUploading
)

function getStatusText(status: string) {
  const map: Record<string, string> = {
    pending_payment: t('afterSale.statusPendingPayment'),
    wait_pay: t('afterSale.statusPendingPayment'),
    paid: t('afterSale.statusPaid'),
    delivered: t('afterSale.statusDelivered'),
    shipped: t('afterSale.statusDelivered'),
    completed: t('afterSale.statusCompleted'),
    dispute: t('afterSale.statusDispute'),
    refunding: t('afterSale.statusRefunding'),
    refunded: t('afterSale.statusRefunded'),
    cancelled: t('afterSale.statusCancelled'),
  }
  return map[status] || status
}

const asStatus = (s: string): { label: string; cls: string } => ({
  pending: { label: t('afterSale.asPending'), cls: 'badge--yellow' },
  approved: { label: t('afterSale.asApproved'), cls: 'badge--green' },
  rejected: { label: t('afterSale.asRejected'), cls: 'badge--red' },
  refunding: { label: t('afterSale.asRefunding'), cls: 'badge--violet' },
  refunded: { label: t('afterSale.asRefunded'), cls: 'badge--green' },
}[s] ?? { label: s, cls: 'badge--neutral' })

const reasonLabel = (key: string) => disputeReasons.value.find(r => r.key === key)?.label ?? key
const typeLabel = (key: string) => afterSaleTypes.value.find(x => x.key === key)?.label ?? key

/** Inline list renderer shared by the main column and the sidebar. */
const AfterSaleList = defineComponent({
  props: { items: { type: Array as () => AfterSaleReply[], required: true }, loading: Boolean, compact: Boolean },
  setup(props) {
    return () => {
      if (props.loading) {
        return h('div', { class: 'flex flex-col gap-2 p-4' }, [1, 2].map(i => h('div', { key: i, class: 'skeleton h-14' })))
      }
      if (!props.items.length) {
        return h('div', { class: 'flex flex-col items-center py-10 text-center' }, [
          h(resolveComponent('UIcon') as any, { name: 'i-lucide-shield-check', class: 'mb-2 size-7 text-n32' }),
          h('div', { class: 'text-sm font-semibold text-n56' }, t('afterSale.noRequests')),
        ])
      }
      return h('ul', { class: 'divide-y divide-n8' }, props.items.map((a) => {
        const st = asStatus(a.status)
        return h('li', { key: a.id, class: 'flex flex-col gap-1.5 px-5 py-3.5' }, [
          h('div', { class: 'flex items-center justify-between gap-3' }, [
            h('span', { class: 'text-xs font-bold text-n56 tabular-nums' }, a.afterSaleNo),
            h('span', { class: ['badge', st.cls] }, st.label),
          ]),
          h('div', { class: 'flex items-center justify-between gap-3' }, [
            h('span', { class: 'truncate text-sm font-bold text-white' }, `${typeLabel(a.type)} · ${reasonLabel(a.reason)}`),
            h('span', { class: 'shrink-0 text-sm font-extrabold text-white tabular-nums' }, formatMoney(a.refundAmount, a.refundCurrency || 'USD')),
          ]),
          props.compact
            ? null
            : h('div', { class: 'flex items-center justify-between gap-3 text-xs font-semibold text-n56' }, [
                h('span', { class: 'truncate' }, `${a.orderNo}${a.desc ? ' · ' + a.desc : ''}`),
                h('span', { class: 'shrink-0 tabular-nums' }, formatDateTime(a.createdAt)),
              ]),
        ])
      }))
    }
  },
})

async function handleFileUpload(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (!files || files.length === 0) return

  form.evidenceUploading = true
  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i]!
      const initRes = await afterSaleApi.initiateEvidenceUpload({
        filename: file.name,
        size: String(file.size),
        contentType: file.type || 'image/png',
        checksumSha256: '0000000000000000000000000000000000000000000000000000000000000000',
      })
      if (!initRes.instantUpload && initRes.uploadUrl) {
        await fetch(initRes.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'image/png' },
          body: file,
        })
      }
      if (initRes.fileId) {
        form.evidenceFileIds.push(initRes.fileId)
        uploadedFileNames.value.push(file.name)
      }
    }
    toast.add({ title: t('afterSale.uploadSuccess', { count: files.length }), color: 'success' })
  } catch (err: any) {
    toast.add({ title: err?.message || t('afterSale.uploadFailed'), color: 'error' })
  } finally {
    form.evidenceUploading = false
    if (target) target.value = ''
  }
}

function removeFile(idx: number) {
  form.evidenceFileIds.splice(idx, 1)
  uploadedFileNames.value.splice(idx, 1)
}

async function submitAfterSale() {
  if (!canSubmit.value) return

  submitting.value = true
  try {
    await afterSaleApi.createAfterSale({
      orderId: form.orderId,
      orderItemId: '',
      type: form.type,
      reason: form.reason,
      desc: form.desc.trim(),
      evidence: form.evidenceFileIds,
    })
    toast.add({ title: t('afterSale.submitSuccess'), color: 'success' })
    await navigateTo('/orders')
  } catch (err: any) {
    toast.add({ title: err?.message || t('afterSale.submitFailed'), color: 'error' })
  } finally {
    submitting.value = false
  }
}

async function fetchOrders() {
  loadingOrder.value = true
  try {
    const res = await orderApi.listOrders({ page: 1, pageSize: 100 })
    if (res.items) {
      allOrders.value = res.items.map((o: any) => ({
        orderId: o.orderId,
        orderNo: o.orderNo,
        status: o.status,
        totalAmount: Number(o.totalAmount || 0) / 100,
        items: [{ name: o.productName || t('common.details'), spec: o.skuSpec || t('common.standardSpec'), image: o.productImage }],
      }))
    }
  } catch {
    allOrders.value = []
  } finally {
    loadingOrder.value = false
  }
}

async function fetchAfterSales() {
  loadingAfterSales.value = true
  try {
    const res = await afterSaleApi.listAfterSales({ page: 1, pageSize: 20 })
    afterSales.value = res.items ?? []
  } catch {
    afterSales.value = []
  } finally {
    loadingAfterSales.value = false
  }
}

onMounted(async () => {
  fetchAfterSales()
  await fetchOrders()
  if (preSelectedOrderId.value) {
    const match = allOrders.value.find(o =>
      o.orderId === preSelectedOrderId.value || o.orderNo === preSelectedOrderId.value
    )
    if (match) form.orderId = match.orderId
  }
  // Coming from the sidebar (no order in query) → show history first
  if (!preSelectedOrderId.value) showForm.value = false
})
</script>
