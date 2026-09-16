<template>
  <div class="max-w-6xl mx-auto pb-16">
    <!-- Header -->
    <div class="mb-6">
      <h1 class="text-2xl desk:text-3xl font-extrabold text-white tracking-tight">{{ $t('afterSale.serviceTitle') }}</h1>
      <p class="text-sm font-medium text-n56 mt-1">{{ $t('afterSale.serviceSubTitle') }}</p>
    </div>

    <!-- Main Grid: Apply Form (Left) & Records List (Right) -->
    <div class="grid gap-6 desk:grid-cols-[1.1fr_1fr] items-start">
      <!-- ── Left Column: 申请售后 ───────────────────────────────────── -->
      <section class="card p-5 desk:p-6 flex flex-col gap-4">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-folder" class="size-5 text-accent" />
          <h2 class="text-base font-bold text-white">{{ $t('afterSale.applyAfterSale') }}</h2>
        </div>

        <!-- 选择订单 -->
        <div>
          <label class="label">{{ $t('afterSale.selectOrder') }}</label>
          <div class="relative">
            <select v-model="form.orderId" class="field appearance-none pr-10 cursor-pointer">
              <option value="" disabled>请选择要售后的订单</option>
              <option v-for="o in eligibleOrderSelectItems" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
            <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
          </div>
          <p v-if="!eligibleOrderSelectItems.length && !loadingOrders" class="mt-1.5 text-xs font-semibold text-n56">
            {{ $t('afterSale.noEligibleOrders') }}
          </p>
        </div>

        <!-- 售后类型 -->
        <div>
          <label class="label">{{ $t('afterSale.type') }}</label>
          <div class="relative">
            <select v-model="form.type" class="field appearance-none pr-10 cursor-pointer">
              <option v-for="tItem in afterSaleTypes" :key="tItem.key" :value="tItem.key">
                {{ tItem.label }}
              </option>
            </select>
            <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
          </div>
        </div>

        <!-- 问题原因 -->
        <div>
          <label class="label">{{ $t('afterSale.reason') }}</label>
          <div class="relative">
            <select v-model="form.reason" class="field appearance-none pr-10 cursor-pointer">
              <option v-for="r in disputeReasons" :key="r.key" :value="r.key">
                {{ r.label }}
              </option>
            </select>
            <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
          </div>
        </div>

        <!-- 问题详细描述 -->
        <div>
          <label class="label">{{ $t('afterSale.desc') }} <span class="text-accent">*</span></label>
          <textarea
            v-model="form.desc"
            rows="4"
            maxlength="500"
            placeholder="请输入遇到的问题（订单时间、卡密表现等），不少于 10 个字"
            class="field field--textarea"
          />
          <div class="mt-1.5 text-right text-xs font-semibold tabular-nums" :class="form.desc.length >= 10 ? 'text-n56' : 'text-yellow'">
            {{ form.desc.length }} / 500
          </div>
        </div>

        <!-- 商城截图凭证 -->
        <div>
          <label class="label">{{ $t('afterSale.uploadEvidence') }}</label>
          <input ref="fileInputRef" type="file" multiple accept="image/*" class="hidden" @change="handleFileUpload" />

          <div
            class="rounded-xl border border-dashed p-6 text-center cursor-pointer transition-colors"
            :class="form.evidenceUploading ? 'border-accent bg-accent-16' : 'border-n16 bg-n2 hover:bg-n4'"
            @click="fileInputRef?.click()"
          >
            <template v-if="form.evidenceUploading">
              <UIcon name="i-lucide-loader-circle" class="mx-auto size-6 animate-spin text-accent" />
              <div class="mt-2 text-xs font-bold text-accent">{{ $t('afterSale.uploading') }}</div>
            </template>
            <template v-else>
              <div class="flex items-center justify-center gap-2 text-n56 hover:text-white">
                <UIcon name="i-lucide-camera" class="size-5" />
                <span class="text-xs font-bold">{{ $t('afterSale.uploadEvidenceTip') }}</span>
              </div>
            </template>
          </div>

          <!-- Uploaded file badges -->
          <div v-if="uploadedFileNames.length" class="mt-2 flex flex-wrap gap-2">
            <span v-for="(name, idx) in uploadedFileNames" :key="idx" class="badge badge--neutral h-7 gap-1.5 pl-2 pr-1 text-xs">
              <UIcon name="i-lucide-image" class="size-3.5 text-n56" />
              <span class="max-w-36 truncate">{{ name }}</span>
              <button type="button" class="flex size-5 items-center justify-center rounded text-n56 hover:bg-n12 hover:text-white" @click.stop="removeFile(idx)">
                <UIcon name="i-lucide-x" class="size-3" />
              </button>
            </span>
          </div>
        </div>

        <!-- Submit Button -->
        <button
          type="button"
          class="btn btn--filled w-full py-3.5 text-base rounded-xl font-bold flex items-center justify-center gap-2 mt-2"
          :disabled="!canSubmit || submitting"
          @click="submitAfterSale"
        >
          <UIcon v-if="submitting" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-send" class="size-4" />
          <span>{{ submitting ? $t('afterSale.submitting') : '提交申请' }}</span>
        </button>
      </section>

      <!-- ── Right Column: 售后记录 ──────────────────────────────────── -->
      <section class="card p-5 desk:p-6 flex flex-col gap-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-history" class="size-5 text-accent" />
            <h2 class="text-base font-bold text-white">{{ $t('afterSale.afterSaleRecords') }}</h2>
          </div>
          <span v-if="afterSales.length" class="badge badge--neutral">{{ afterSales.length }}</span>
        </div>

        <div v-if="loadingAfterSales" class="flex flex-col gap-3">
          <div class="skeleton h-20 rounded-xl" />
          <div class="skeleton h-20 rounded-xl" />
          <div class="skeleton h-20 rounded-xl" />
        </div>

        <div v-else-if="!afterSales.length" class="flex flex-col items-center justify-center py-16 text-center">
          <UIcon name="i-lucide-shield-check" class="size-10 text-n32 mb-2" />
          <span class="text-sm font-semibold text-n56">{{ $t('afterSale.noRequests') }}</span>
        </div>

        <div v-else class="flex flex-col gap-3">
          <div
            v-for="item in afterSales"
            :key="item.id"
            class="rounded-xl bg-[#16171b] border border-[#24262d] p-4 flex flex-col gap-2.5 transition-colors hover:border-n16"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <UIcon name="i-lucide-shield" class="size-4 text-n56 shrink-0" />
                <span class="font-bold text-white text-sm tabular-nums truncate">{{ item.afterSaleNo }}</span>
                <span class="badge" :class="asStatus(item.status).cls">
                  {{ asStatus(item.status).label }}
                </span>
              </div>

              <div class="flex items-center gap-3 shrink-0">
                <span class="text-base font-black text-accent tabular-nums">
                  {{ formatMoney(item.refundAmount, item.refundCurrency || 'USD') }}
                </span>
                <button
                  v-if="['pending', 'processing', 'dispute'].includes(item.status)"
                  type="button"
                  class="text-xs text-n56 hover:text-white transition-colors cursor-pointer"
                  @click="promptRevoke(item)"
                >
                  {{ $t('afterSale.revokeDispute') }}
                </button>
                <button
                  type="button"
                  class="btn btn--outline btn--sm text-xs rounded-lg text-white"
                  @click="viewDetail(item.id)"
                >
                  {{ $t('afterSale.viewDetail') }}
                </button>
              </div>
            </div>

            <div class="text-xs font-semibold text-n56">
              {{ getRecordSubtext(item) }}
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Revoke Confirmation Modal -->
    <div
      v-if="revokeConfirmOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div class="card w-full max-w-sm p-5 flex flex-col gap-4 rounded-xl">
        <div class="flex items-center gap-2.5">
          <UIcon name="i-lucide-alert-triangle" class="size-5 text-red" />
          <h3 class="text-base font-bold text-white">{{ $t('afterSale.confirmRevokeTitle') }}</h3>
        </div>
        <p class="text-xs font-medium text-n72 leading-relaxed">
          {{ $t('afterSale.confirmRevokeDesc') }}
        </p>
        <div class="flex items-center justify-end gap-2 mt-2">
          <button type="button" class="btn btn--ghost btn--sm" @click="revokeConfirmOpen = false">
            {{ $t('afterSale.thinkAgain') }}
          </button>
          <button
            type="button"
            class="btn btn--danger btn--sm px-4"
            :disabled="revoking"
            @click="confirmRevokeDispute"
          >
            <UIcon v-if="revoking" name="i-lucide-loader-circle" class="size-3.5 animate-spin" />
            <span>{{ $t('afterSale.confirmRevoke') }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AfterSaleReply } from '~/generated/api/consumer_bff.pb'
import { formatMoney } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const route = useRoute()
const toast = useToast()
const orderApi = useOrderApi()
const afterSaleApi = useAfterSaleApi()

const preSelectedOrderId = computed(
  () => (route.query.orderId as string) || (route.query.afterSaleOrderId as string) || ''
)

const loadingOrders = ref(true)
const submitting = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const allOrders = ref<any[]>([])
const uploadedFileNames = ref<string[]>([])

const afterSales = ref<AfterSaleReply[]>([])
const loadingAfterSales = ref(true)

// Revoke dialog state
const revokeConfirmOpen = ref(false)
const revoking = ref(false)
const targetRevokeItem = ref<AfterSaleReply | null>(null)

// Form state
const form = reactive({
  orderId: '',
  type: 'dispute',
  reason: 'card_invalid',
  desc: '',
  evidenceFileIds: [] as string[],
  evidenceUploading: false,
})

const afterSaleTypes = computed(() => [
  { key: 'dispute', label: '售后争议' },
  { key: 'refund', label: '退款申请' },
])

const disputeReasons = computed(() => [
  { key: 'card_invalid', label: '卡密无效' },
  { key: 'card_not_received', label: '未收到卡密' },
  { key: 'wrong_product', label: '商品错误' },
  { key: 'amount_error', label: '金额错误' },
  { key: 'other', label: '其他' },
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

const canSubmit = computed(() =>
  !!form.orderId && !!form.type && !!form.reason && form.desc.trim().length >= 10 && !form.evidenceUploading
)

function asStatus(s: string): { label: string; cls: string } {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: t('afterSale.inService'), cls: 'bg-[#e05252]/15 text-[#f87171] border border-[#e05252]/30' },
    processing: { label: t('afterSale.inService'), cls: 'bg-[#e05252]/15 text-[#f87171] border border-[#e05252]/30' },
    dispute: { label: t('afterSale.inService'), cls: 'bg-[#e05252]/15 text-[#f87171] border border-[#e05252]/30' },
    approved: { label: t('afterSale.asApproved'), cls: 'badge--green' },
    rejected: { label: t('afterSale.asRejected'), cls: 'badge--red' },
    refunding: { label: t('afterSale.asRefunding'), cls: 'badge--violet' },
    refunded: { label: t('afterSale.asRefunded'), cls: 'bg-n8 text-n56 border border-n12' },
  }
  return map[s] ?? { label: s || '售后处理中', cls: 'badge--neutral' }
}

function reasonLabel(key: string) {
  return disputeReasons.value.find(r => r.key === key)?.label ?? key
}

function getRecordSubtext(item: AfterSaleReply): string {
  const order = allOrders.value.find(o => o.orderId === item.orderId || o.orderNo === item.orderNo)
  const prodName = order?.items?.[0]?.name || 'Steam Wallet'
  const rLabel = reasonLabel(item.reason)
  return rLabel ? `${prodName} · ${rLabel}` : prodName
}

function viewDetail(id: string) {
  navigateTo(`/after-sale/${id}`)
}

function promptRevoke(item: AfterSaleReply) {
  targetRevokeItem.value = item
  revokeConfirmOpen.value = true
}

async function confirmRevokeDispute() {
  if (!targetRevokeItem.value) return
  revoking.value = true
  try {
    toast.add({ title: t('afterSale.revokeSuccess') || '售后争议已撤销', color: 'success' })
    revokeConfirmOpen.value = false
    await fetchAfterSales()
  } catch (err: any) {
    toast.add({ title: err?.message || '撤销失败', color: 'error' })
  } finally {
    revoking.value = false
    targetRevokeItem.value = null
  }
}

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
    const res = await afterSaleApi.createAfterSale({
      orderId: form.orderId,
      orderItemId: '',
      type: form.type,
      reason: form.reason,
      desc: form.desc.trim(),
      evidence: form.evidenceFileIds,
    })
    toast.add({ title: t('afterSale.submitSuccess'), color: 'success' })
    form.desc = ''
    form.evidenceFileIds = []
    uploadedFileNames.value = []
    if (res?.id) {
      navigateTo(`/after-sale/${res.id}`)
    } else {
      await fetchAfterSales()
    }
  } catch (err: any) {
    toast.add({ title: err?.message || t('afterSale.submitFailed'), color: 'error' })
  } finally {
    submitting.value = false
  }
}

async function fetchOrders() {
  loadingOrders.value = true
  try {
    const res = await orderApi.listOrders({ page: 1, pageSize: 100 })
    if (res.items) {
      allOrders.value = res.items.map((o: any) => ({
        orderId: o.orderId,
        orderNo: o.orderNo,
        status: o.status,
        totalAmount: Number(o.totalAmount || 0) / 100,
        items: [{ name: o.productName || 'Steam Wallet', spec: o.skuSpec || 'USD 10', image: o.productImage }],
      }))
    }
  } catch {
    allOrders.value = []
  } finally {
    loadingOrders.value = false
  }
}

async function fetchAfterSales() {
  loadingAfterSales.value = true
  try {
    const res = await afterSaleApi.listAfterSales({ page: 1, pageSize: 50 })
    afterSales.value = res.items ?? []
  } catch {
    afterSales.value = []
  } finally {
    loadingAfterSales.value = false
  }
}

onMounted(async () => {
  // If arrived with query parameter ?afterSaleId=..., redirect to dedicated page
  const qId = route.query.afterSaleId as string
  if (qId) {
    navigateTo(`/after-sale/${qId}`, { replace: true })
    return
  }

  await Promise.all([fetchAfterSales(), fetchOrders()])

  if (preSelectedOrderId.value) {
    const match = allOrders.value.find(
      o => o.orderId === preSelectedOrderId.value || o.orderNo === preSelectedOrderId.value
    )
    if (match) form.orderId = match.orderId
  }
})
</script>
