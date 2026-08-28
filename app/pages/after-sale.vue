<template>
  <div class="after-sale-page min-h-screen bg-[#0a0a0f] text-white pb-16">
    <PageHeader :title="$t('afterSale.title')" back="/orders" />

    <div class="max-w-xl mx-auto px-4 py-5 space-y-4">

      <!-- Header card -->
      <div class="bg-gradient-to-r from-[#1a1a0a] to-[#1a1508] border border-[#ffd700]/20 rounded-2xl p-5">
        <div class="flex items-center gap-3 mb-2">
          <div class="w-10 h-10 rounded-xl bg-[#ffd700]/10 flex items-center justify-center text-xl">🛡️</div>
          <div>
            <div class="font-bold text-white text-base">{{ $t('afterSale.title') }}</div>
            <div class="text-xs text-zinc-400">{{ $t('afterSale.subTitle') }}</div>
          </div>
        </div>
        <div class="text-xs text-zinc-400 space-y-0.5 pl-1 border-t border-white/5 pt-3">
          <div class="flex items-center gap-1.5"><span class="text-[#ffd700]">•</span>{{ $t('afterSale.notice1') }}</div>
          <div class="flex items-center gap-1.5"><span class="text-[#ffd700]">•</span>{{ $t('afterSale.notice2') }}</div>
        </div>
      </div>

      <!-- Loading skeleton -->
      <div v-if="loadingOrder" class="space-y-4">
        <div class="h-20 bg-white/5 rounded-2xl animate-pulse" />
        <div class="h-32 bg-white/5 rounded-2xl animate-pulse" />
      </div>

      <template v-else>
        <!-- Order Info card -->
        <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 space-y-3">
          <div class="text-sm font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-clipboard-document-list" class="w-4 h-4 text-[#ffd700]" />
            {{ $t('afterSale.linkedOrder') }}
          </div>

          <!-- Order selector if no pre-selected order -->
          <div v-if="!preSelectedOrderId || !selectedOrder" class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('afterSale.selectOrder') }} <span class="text-[#ffd700]">*</span></label>
            <USelect
              v-model="form.orderId"
              :items="eligibleOrderSelectItems"
              :placeholder="$t('afterSale.selectOrderPlaceholder')"
              class="w-full"
            />
          </div>

          <!-- Pre-selected order detail display -->
          <div v-if="selectedOrder" class="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
            <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1a1a2e] to-[#2d2d44] flex items-center justify-center text-xl shrink-0 border border-white/10 overflow-hidden">
              <img v-if="selectedOrder.items?.[0]?.image" :src="selectedOrder.items[0].image" class="w-full h-full object-cover" />
              <span v-else>🎮</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white truncate">{{ selectedOrder.items?.[0]?.name || $t('common.details') }}</div>
              <div class="text-xs text-zinc-400 font-mono mt-0.5">{{ selectedOrder.orderNo }}</div>
            </div>
            <div class="text-right shrink-0">
              <div class="text-sm font-bold text-[#ffd700]">${{ (selectedOrder.totalAmount || 0).toFixed(2) }}</div>
              <div class="text-xs text-zinc-500">{{ getStatusText(selectedOrder.status) }}</div>
            </div>
          </div>
        </div>

        <!-- Form card -->
        <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 space-y-5">
          <div class="text-sm font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-pencil-square" class="w-4 h-4 text-[#ffd700]" />
            {{ $t('afterSale.afterSaleInfo') }}
          </div>

          <!-- 售后类型 -->
          <div class="space-y-2">
            <label class="text-xs text-zinc-400 font-medium">{{ $t('afterSale.type') }} <span class="text-[#ffd700]">*</span></label>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="tItem in afterSaleTypes"
                :key="tItem.key"
                type="button"
                class="py-4 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center space-y-1"
                :class="form.type === tItem.key
                  ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700] shadow-[0_0_16px_rgba(255,215,0,0.12)]'
                  : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:border-white/20'"
                @click="form.type = tItem.key"
              >
                <div class="text-xl">{{ tItem.icon }}</div>
                <div>{{ tItem.label }}</div>
              </button>
            </div>
          </div>

          <!-- 问题原因 -->
          <div class="space-y-2">
            <label class="text-xs text-zinc-400 font-medium">{{ $t('afterSale.reason') }} <span class="text-[#ffd700]">*</span></label>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="r in disputeReasons"
                :key="r.key"
                type="button"
                class="px-3 py-2.5 rounded-xl text-xs border text-left transition-all cursor-pointer"
                :class="form.reason === r.key
                  ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700] font-bold shadow-[0_0_12px_rgba(255,215,0,0.1)]'
                  : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:border-white/20'"
                @click="form.reason = r.key"
              >
                {{ r.label }}
              </button>
            </div>
          </div>

          <!-- 问题描述 -->
          <div class="space-y-2">
            <label class="text-xs text-zinc-400 font-medium">{{ $t('afterSale.desc') }} <span class="text-[#ffd700]">*</span></label>
            <textarea
              v-model="form.desc"
              rows="4"
              :placeholder="$t('afterSale.descPlaceholder')"
              class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/20 transition-all resize-none leading-relaxed"
            />
            <div class="text-right text-xs" :class="form.desc.length > 500 ? 'text-red-400' : 'text-zinc-500'">
              {{ form.desc.length }} / 500
            </div>
          </div>

          <!-- 上传凭证 -->
          <div class="space-y-2">
            <label class="text-xs text-zinc-400 font-medium">{{ $t('afterSale.uploadEvidence') }} <span class="text-zinc-500">（{{ $t('common.optional') }}）</span></label>
            <input
              ref="fileInputRef"
              type="file"
              multiple
              accept="image/*"
              class="hidden"
              @change="handleFileUpload"
            />

            <div
              class="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all"
              :class="form.evidenceUploading
                ? 'border-[#ffd700]/50 bg-[#ffd700]/5'
                : form.evidenceFileIds.length > 0
                  ? 'border-[#ffd700]/40 bg-[#ffd700]/5'
                  : 'border-white/15 bg-white/[0.02] hover:border-[#ffd700]/40 hover:bg-[#ffd700]/5'"
              @click="!form.evidenceUploading && fileInputRef?.click()"
            >
              <div v-if="form.evidenceUploading" class="space-y-2">
                <div class="w-7 h-7 border-2 border-[#ffd700]/50 border-t-[#ffd700] rounded-full animate-spin mx-auto" />
                <div class="text-xs text-[#ffd700] font-bold animate-pulse">{{ $t('afterSale.uploading') }}</div>
              </div>
              <div v-else-if="form.evidenceFileIds.length > 0" class="space-y-1">
                <UIcon name="i-heroicons-check-circle" class="w-8 h-8 text-[#ffd700] mx-auto" />
                <div class="text-xs text-[#ffd700] font-bold">{{ $t('afterSale.uploadedCount', { count: form.evidenceFileIds.length }) }}</div>
                <div class="text-xs text-zinc-400">{{ $t('afterSale.clickToAddMore') }}</div>
              </div>
              <div v-else class="space-y-1">
                <UIcon name="i-heroicons-arrow-up-tray" class="w-8 h-8 text-zinc-500 mx-auto" />
                <div class="text-xs text-zinc-400">{{ $t('afterSale.clickToUpload') }}</div>
                <div class="text-xs text-zinc-600 mt-0.5">{{ $t('afterSale.uploadTip') }}</div>
              </div>
            </div>

            <!-- Uploaded files tags -->
            <div v-if="uploadedFileNames.length > 0" class="flex flex-wrap gap-2">
              <div
                v-for="(name, idx) in uploadedFileNames"
                :key="idx"
                class="flex items-center gap-1.5 px-2.5 py-1 bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-lg"
              >
                <UIcon name="i-heroicons-photo" class="w-3.5 h-3.5 text-[#ffd700] shrink-0" />
                <span class="text-xs text-[#ffd700] max-w-[120px] truncate">{{ name }}</span>
                <button class="text-zinc-400 hover:text-red-400 transition-colors" @click.stop="removeFile(idx)">
                  <UIcon name="i-heroicons-x-mark" class="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Submit -->
        <div class="space-y-3 pt-1">
          <button
            class="w-full py-4 rounded-2xl font-bold text-sm transition-all"
            :class="canSubmit && !submitting
              ? 'bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] hover:opacity-90 shadow-lg shadow-[#ffd700]/20 active:scale-[0.98] cursor-pointer'
              : 'bg-white/5 border border-white/10 text-zinc-500 cursor-not-allowed opacity-50'"
            :disabled="!canSubmit || submitting"
            @click="submitAfterSale"
          >
            <span v-if="submitting" class="flex items-center justify-center gap-2">
              <div class="w-4 h-4 border-2 border-[#0a0a0f]/40 border-t-[#0a0a0f] rounded-full animate-spin" />
              {{ $t('afterSale.submitting') }}
            </span>
            <span v-else>{{ $t('afterSale.submitBtn') }}</span>
          </button>
          <button
            class="w-full py-3 rounded-2xl text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            @click="navigateTo('/orders')"
          >
            {{ $t('afterSale.cancelBackOrders') }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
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

const allOrders = ref<any[]>([])
const uploadedFileNames = ref<string[]>([])

const form = reactive({
  orderId: '',
  type: 'refund',
  reason: 'card_invalid',
  desc: '',
  evidenceFileIds: [] as string[],
  evidenceUploading: false,
})

const afterSaleTypes = computed(() => [
  { key: 'refund', icon: '💰', label: t('afterSale.typeRefund') },
  { key: 'dispute', icon: '⚖️', label: t('afterSale.typeDispute') },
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
    label: `${o.orderNo} — ${getStatusText(o.status)} — $${(o.totalAmount || 0).toFixed(2)}`,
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

onMounted(async () => {
  await fetchOrders()
  if (preSelectedOrderId.value) {
    const match = allOrders.value.find(o =>
      o.orderId === preSelectedOrderId.value || o.orderNo === preSelectedOrderId.value
    )
    if (match) form.orderId = match.orderId
  }
})
</script>
