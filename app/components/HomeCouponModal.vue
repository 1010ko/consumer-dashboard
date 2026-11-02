<template>
  <div>
    <!-- ── 右下角悬浮领券按钮 ──────────────────────────────────────── -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 translate-y-4 scale-75"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-4 scale-75"
    >
      <button
        v-if="hasAvailableCoupons && !isOpen"
        type="button"
        class="group fixed bottom-20 right-4 tab:bottom-8 tab:right-8 z-40 flex size-12 tab:size-14 items-center justify-center rounded-full bg-[#facc15] hover:bg-[#eab308] text-black shadow-[0_4px_24px_rgba(250,204,21,0.45)] hover:shadow-[0_6px_28px_rgba(250,204,21,0.65)] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none"
        :aria-label="$t('coupons.modalTitle')"
        @click="openModal"
      >
        <UIcon name="i-lucide-gift" class="size-6 tab:size-7 text-black transition-transform group-hover:rotate-12" />
        <span
          v-if="unclaimedCount > 0"
          class="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ef4444] px-1 text-[11px] font-black text-white shadow ring-2 ring-[#0f1012] tabular-nums"
        >
          {{ unclaimedCount }}
        </span>
      </button>
    </Transition>

    <!-- ── 优惠券弹窗 ──────────────────────────────────────────────── -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        @click.self="closeModal"
      >
        <div
          class="relative w-full max-w-[440px] rounded-2xl bg-[#141518] border border-white/10 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200"
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-gift" class="size-5 text-[#facc15] shrink-0" />
                <h3 class="text-base sm:text-lg font-extrabold text-white tracking-wide truncate">
                  {{ $t('coupons.modalTitle') }}
                </h3>
              </div>
              <p class="mt-1 text-xs text-n56 font-medium">
                {{ $t('coupons.modalSubtitle') }}
              </p>
            </div>
            <button
              type="button"
              class="rounded-lg p-1 text-n56 hover:text-white hover:bg-white/5 transition-colors shrink-0"
              :aria-label="$t('common.close')"
              @click="closeModal"
            >
              <UIcon name="i-lucide-x" class="size-4" />
            </button>
          </div>

          <!-- 券列表 -->
          <div class="mt-4 flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
            <div
              v-for="coupon in availableCoupons"
              :key="coupon.couponId"
              class="relative flex items-center justify-between gap-3 rounded-xl bg-[#1b1c21] border border-white/5 p-3.5 hover:border-white/10 transition-colors"
            >
              <!-- 左侧面值与门槛 -->
              <div class="flex flex-col items-center justify-center min-w-[76px] shrink-0 text-center">
                <div class="text-2xl font-black tabular-nums text-[#facc15] leading-none">
                  {{ getCouponVal(coupon).symbol }}{{ getCouponVal(coupon).val }}<span v-if="getCouponVal(coupon).unit" class="text-xs ml-0.5 font-bold">{{ getCouponVal(coupon).unit }}</span>
                </div>
                <div class="mt-1.5 text-[11px] font-medium text-n56 whitespace-nowrap">
                  {{ getThreshold(coupon) }}
                </div>
              </div>

              <!-- 分隔虚线 -->
              <div class="h-9 w-px border-r border-dashed border-white/10 shrink-0" />

              <!-- 中间信息 -->
              <div class="min-w-0 flex-1 flex flex-col justify-center">
                <div class="text-sm font-bold text-white truncate" :title="coupon.name">
                  {{ coupon.name }}
                </div>
                <div class="mt-1 text-[11px] text-n56 font-medium truncate">
                  {{ getExpiry(coupon) }}
                </div>
              </div>

              <!-- 右侧按钮 -->
              <button
                v-if="isClaimed(coupon.couponId)"
                type="button"
                disabled
                class="shrink-0 rounded-full bg-white/10 text-n56 font-bold text-xs px-3.5 py-1.5 cursor-default min-w-[72px]"
              >
                {{ $t('coupons.claimed') }}
              </button>
              <button
                v-else
                type="button"
                :disabled="isClaiming(coupon.couponId)"
                class="shrink-0 rounded-full bg-[#facc15] hover:bg-[#eab308] text-black font-extrabold text-xs px-3.5 py-1.5 shadow-sm transition-all active:scale-95 flex items-center justify-center min-w-[72px] disabled:opacity-60"
                @click="handleClaim(coupon)"
              >
                <UIcon
                  v-if="isClaiming(coupon.couponId)"
                  name="i-lucide-loader-circle"
                  class="size-3.5 animate-spin text-black"
                />
                <span v-else>{{ $t('coupons.claimNow') }}</span>
              </button>
            </div>
          </div>

          <!-- Footer -->
          <div class="mt-5 flex items-center justify-between pt-3 border-t border-white/5">
            <button
              type="button"
              class="text-xs font-semibold text-n56 hover:text-white transition-colors"
              @click="closeModal"
            >
              {{ $t('coupons.notNow') }}
            </button>

            <button
              type="button"
              class="text-xs font-semibold text-n56 hover:text-[#facc15] transition-colors flex items-center gap-0.5"
              @click="goToMyCoupons"
            >
              <span>{{ $t('coupons.viewMyCoupons') }}</span>
              <UIcon name="i-lucide-chevron-right" class="size-3.5" />
            </button>

            <button
              type="button"
              :disabled="claimingAll || isAllClaimed"
              class="rounded-full bg-[#facc15] hover:bg-[#eab308] text-black font-extrabold text-xs sm:text-sm px-4 py-2 shadow-lg transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              @click="handleClaimAll"
            >
              <UIcon v-if="claimingAll" name="i-lucide-loader-circle" class="size-4 animate-spin text-black" />
              <span>{{ isAllClaimed ? $t('coupons.allClaimed') : $t('coupons.claimAll') }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import type { CouponItem } from '~/generated/api/consumer_bff.pb'
import {
  formatCouponValue,
  formatCouponThreshold,
  formatCouponExpiry,
} from '~/utils/coupon'

const { t } = useI18n()
const toast = useToast()
const couponApi = useCouponApi()
const storeContext = useStoreContext()
const authStore = useAuthStore()
const { openLogin } = useAuthModal()

const isOpen = ref(false)
const availableCoupons = ref<CouponItem[]>([])
const loading = ref(false)
const claimingIds = ref<Set<string>>(new Set())
const claimedIds = ref<Set<string>>(new Set())
const claimingAll = ref(false)

const hasAvailableCoupons = computed(() => availableCoupons.value.length > 0)
const unclaimedCount = computed(() =>
  availableCoupons.value.filter(c => !claimedIds.value.has(c.couponId)).length,
)
const isAllClaimed = computed(() => hasAvailableCoupons.value && unclaimedCount.value === 0)

function isClaiming(couponId: string) {
  return claimingIds.value.has(couponId)
}

function isClaimed(couponId: string) {
  return claimedIds.value.has(couponId)
}

function getCouponVal(c: CouponItem) {
  return formatCouponValue(c, t('coupons.discountOff'))
}

function getThreshold(c: CouponItem) {
  return formatCouponThreshold(c, t)
}

function getExpiry(c: CouponItem) {
  return formatCouponExpiry(c, t)
}

function openModal() {
  isOpen.value = true
}

function closeModal() {
  isOpen.value = false
}

function goToMyCoupons() {
  closeModal()
  navigateTo(storeContext.path('/coupons'))
}

async function fetchAvailableCoupons() {
  try {
    loading.value = true
    const res = await couponApi.listAvailableCoupons()
    const items = res?.items ?? []
    availableCoupons.value = items

    // 如果接口已不返回某些已领取的券，同步维护已领集合
    if (!items.length) {
      if (isAllClaimed.value) {
        // 说明全部已领完
      }
    }

    // 仅在当前会话未展示过、且有可领券时自动弹出一次
    if (items.length > 0 && import.meta.client) {
      const shownKey = `home_coupon_auto_opened_${storeContext.store.value?.storeId || 'default'}`
      if (!sessionStorage.getItem(shownKey)) {
        isOpen.value = true
        sessionStorage.setItem(shownKey, '1')
      }
    }
  } catch {
    availableCoupons.value = []
  } finally {
    loading.value = false
  }
}

async function handleClaim(coupon: CouponItem) {
  if (!authStore.isLoggedIn) {
    openLogin()
    return
  }

  const cid = coupon.couponId
  if (claimingIds.value.has(cid) || claimedIds.value.has(cid)) return

  claimingIds.value.add(cid)
  try {
    await couponApi.claimCoupon(cid)
    claimedIds.value.add(cid)
    toast.add({ title: t('coupons.claimSuccess'), color: 'success' })
    await fetchAvailableCoupons()
  } catch (err: any) {
    const reason = err?.reason || err?.data?.reason
    if (reason === 'COUPON_CLAIM_LIMIT_REACHED') {
      toast.add({ title: t('apiErrors.COUPON_CLAIM_LIMIT_REACHED'), color: 'error' })
    } else if (reason === 'COUPON_NOT_CLAIMABLE') {
      toast.add({ title: t('apiErrors.COUPON_NOT_CLAIMABLE'), color: 'error' })
    } else {
      toast.add({ title: err?.message || t('common.networkError'), color: 'error' })
    }
    await fetchAvailableCoupons()
  } finally {
    claimingIds.value.delete(cid)
  }
}

async function handleClaimAll() {
  if (!authStore.isLoggedIn) {
    openLogin()
    return
  }

  const unclaims = availableCoupons.value.filter(c => !claimedIds.value.has(c.couponId))
  if (!unclaims.length || claimingAll.value) return

  claimingAll.value = true
  try {
    const results = await Promise.allSettled(
      unclaims.map(c => couponApi.claimCoupon(c.couponId)),
    )

    let successCount = 0
    let lastError: any = null

    results.forEach((r, idx) => {
      const cid = unclaims[idx].couponId
      if (r.status === 'fulfilled') {
        successCount++
        claimedIds.value.add(cid)
      } else {
        lastError = r.reason
      }
    })

    if (successCount > 0) {
      toast.add({ title: t('coupons.claimSuccess'), color: 'success' })
    } else if (lastError) {
      const reason = lastError?.reason || lastError?.data?.reason
      if (reason === 'COUPON_CLAIM_LIMIT_REACHED') {
        toast.add({ title: t('apiErrors.COUPON_CLAIM_LIMIT_REACHED'), color: 'error' })
      } else if (reason === 'COUPON_NOT_CLAIMABLE') {
        toast.add({ title: t('apiErrors.COUPON_NOT_CLAIMABLE'), color: 'error' })
      } else {
        toast.add({ title: lastError?.message || t('common.networkError'), color: 'error' })
      }
    }

    await fetchAvailableCoupons()
  } finally {
    claimingAll.value = false
  }
}

// 登录成功后刷新可领列表（会员每人限领不同）
watch(
  () => authStore.isLoggedIn,
  (isLoggedIn) => {
    if (isLoggedIn) {
      fetchAvailableCoupons()
    }
  },
)

// 商城切换时刷新
watch(
  () => storeContext.store.value?.storeId,
  (next, prev) => {
    if (next && prev && next !== prev) {
      claimedIds.value.clear()
      fetchAvailableCoupons()
    }
  },
)

onMounted(() => {
  fetchAvailableCoupons()
})
</script>

