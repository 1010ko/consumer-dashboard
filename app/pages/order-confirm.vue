<template>
  <div class="min-h-screen bg-[#0a0a0f] text-white pb-28">
    <PageHeader :title="$t('orderConfirm.title')" back="/products" />

    <!-- Loading Skeleton -->
    <div v-if="loading" class="max-w-[720px] mx-auto p-5 animate-pulse space-y-4">
      <div class="h-28 bg-white/3 border border-white/6 rounded-2xl"></div>
      <div class="h-20 bg-white/3 border border-white/6 rounded-2xl"></div>
      <div class="h-32 bg-white/3 border border-white/6 rounded-2xl"></div>
    </div>

    <div v-else class="max-w-[720px] mx-auto p-5 space-y-4">
      <!-- 1. Recharge Info Confirmation Card (充值信息确认 - 100% 动态对齐商品要素) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-4 flex items-center justify-between">
          <span class="flex items-center gap-2">
            <span>{{ $t('orderConfirm.rechargeInfoTitle') }}</span>
          </span>
          <button
            v-if="!isEditingAccount"
            class="text-xs text-[#ffd700] hover:underline flex items-center gap-1 cursor-pointer"
            @click="isEditingAccount = true"
          >
            <span>{{ $t('orderConfirm.editInfo') }}</span>
          </button>
        </div>

        <!-- View Mode: Display Summary matching active fields -->
        <div v-if="!isEditingAccount" class="space-y-3 bg-white/[0.02] border border-white/[0.05] rounded-xl p-4">
          <div
            v-for="(field, idx) in activeFields"
            :key="field.atomCode"
            class="flex justify-between items-center text-xs"
            :class="idx > 0 ? 'border-t border-white/5 pt-2.5' : ''"
          >
            <span class="text-zinc-400 font-medium">{{ field.label }}</span>
            <span
              class="text-sm font-semibold"
              :class="field.atomCode === 'ACCOUNT' ? 'text-[#ffd700] font-bold' : field.atomCode === 'EMAIL' ? 'text-white font-mono text-xs' : 'text-white'"
            >
              {{ getFieldValue(field.atomCode) || $t('orderConfirm.notFilled') }}
            </span>
          </div>

          <!-- Bottom Warning Banner inside card -->
          <div class="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-center text-xs text-amber-400 flex items-center justify-between gap-2">
            <span class="flex items-center gap-1">
              <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 shrink-0" />
              <span>{{ $t('orderConfirm.confirmNotice') }}</span>
            </span>
            <button class="text-xs text-[#ffd700] font-bold hover:underline shrink-0 cursor-pointer" @click="isEditingAccount = true">
              {{ $t('orderConfirm.modifyInfo') }}
            </button>
          </div>
        </div>

        <!-- Edit Mode: Render active fields dynamically -->
        <div v-else class="space-y-3">
          <div v-for="field in activeFields" :key="field.atomCode">
            <label class="text-xs text-zinc-400 mb-1 block">
              {{ field.label }} <span v-if="field.required" class="text-red-400">*</span>
            </label>

            <!-- SELECT Control -->
            <div v-if="field.control === 'SELECT' || (elementOptionsMap[field.atomCode] && (elementOptionsMap[field.atomCode]?.length ?? 0) > 0)">
              <USelect
                :model-value="getFieldValue(field.atomCode)"
                :items="getFieldOptions(field)"
                :placeholder="field.required ? $t('orderConfirm.pleaseSelect') : $t('orderConfirm.pleaseSelectOptional')"
                class="w-full"
                @update:model-value="(val) => setFieldValue(field.atomCode, val)"
              />
            </div>

            <!-- TEXTAREA Control -->
            <div v-else-if="field.control === 'TEXTAREA'">
              <textarea
                :value="getFieldValue(field.atomCode)"
                rows="2"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ffd700]"
                @input="(e) => setFieldValue(field.atomCode, (e.target as HTMLTextAreaElement).value)"
              />
            </div>

            <!-- Default TEXT Input Control -->
            <div v-else>
              <input
                :value="getFieldValue(field.atomCode)"
                type="text"
                :placeholder="getFieldPlaceholder(field.atomCode)"
                class="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#ffd700]"
                @input="(e) => setFieldValue(field.atomCode, (e.target as HTMLInputElement).value)"
              />
            </div>
          </div>

          <button
            class="w-full py-2 bg-[#ffd700]/15 border border-[#ffd700]/30 text-[#ffd700] font-bold text-xs rounded-xl hover:bg-[#ffd700]/25 cursor-pointer transition-all mt-2"
            @click="isEditingAccount = false"
          >
            {{ $t('orderConfirm.saveAndConfirm') }}
          </button>
        </div>
      </div>

      <!-- 2. Product Info Card (商品信息 - 原型 UI 卡片) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-4 flex items-center gap-2">
          <span>{{ $t('orderConfirm.productInfoTitle') }}</span>
        </div>
        <div v-for="item in items" :key="item.productId" class="space-y-3">
          <div class="flex items-center gap-3.5">
            <div class="w-20 h-20 rounded-[10px] overflow-hidden shrink-0 bg-white/5 border border-white/10 flex items-center justify-center text-2xl">
              <img v-if="item.image && item.image !== '/logo.png'" :src="item.image" class="w-full h-full object-cover" />
              <span v-else>🎮</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white mb-1 truncate">{{ item.name }}</div>
              <div class="text-xs text-zinc-400 mb-1.5">{{ item.spec }}</div>
              <div class="text-sm font-bold text-[#ffd700]">${{ (item.price || 0).toFixed(2) }}</div>
              <div class="text-xs text-zinc-500 mt-0.5">{{ $t('orderConfirm.subtotal') }} ${{ ((item.price || 0) * (item.quantity || 1)).toFixed(2) }}</div>
            </div>
            <div class="text-right shrink-0">
              <span class="text-xs text-zinc-500">×{{ item.quantity }}</span>
            </div>
          </div>

          <!-- Bottom In-Stock Banner matching prototype -->
          <div class="p-2.5 px-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <UIcon name="i-heroicons-check-circle" class="w-4 h-4 text-emerald-400" />
            <span>{{ $t('orderConfirm.inStock') }}</span>
          </div>
        </div>
      </div>

      <!-- 3. Country/Region Selector (选择国家/地区 - 原型 UI 卡片) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 relative">
        <div class="text-[15px] font-bold text-white mb-3 flex items-center gap-2">
          <span>{{ $t('orderConfirm.selectCountryRegion') }}</span>
        </div>

        <!-- Trigger Box -->
        <div
          class="border-2 rounded-xl p-3.5 flex items-center justify-between cursor-pointer transition-all bg-white/[0.02] hover:bg-white/5"
          :class="showCountryDropdown ? 'border-[#ffd700]' : 'border-[#ffd700]/70'"
          @click="showCountryDropdown = !showCountryDropdown"
        >
          <div class="flex items-center gap-3">
            <span class="text-2xl leading-none">{{ selectedCountry?.flag || '🌐' }}</span>
            <div>
              <div class="text-sm font-bold text-white">{{ selectedCountry?.name || $t('orderConfirm.selectCountryRegion') }}</div>
              <div class="text-xs text-zinc-400 mt-0.5">
                {{ selectedCountry?.payCurrency ? `${selectedCountry.payCurrency} (${getCurrencyName(selectedCountry.payCurrency)})` : $t('orderConfirm.selectSettlementCountry') }}
              </div>
            </div>
          </div>
          <UIcon :name="showCountryDropdown ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'" class="w-5 h-5 text-[#ffd700]" />
        </div>

        <!-- Local Price Banner -->
        <div class="mt-3 p-3 bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-xl flex items-center justify-between text-xs">
          <span class="text-zinc-300 font-medium flex items-center gap-1.5">
            <span>{{ $t('orderConfirm.localPrice') }}</span>
          </span>
          <span class="text-base font-extrabold text-[#ffd700]">
            {{ localPayCurrencySymbol }} {{ localPayAmountFormatted }}
          </span>
        </div>

        <!-- Dropdown Menu -->
        <div
          v-if="showCountryDropdown"
          class="absolute top-full left-0 right-0 mt-2 bg-[#12121a] border-2 border-[#ffd700]/80 rounded-2xl p-4 z-50 shadow-2xl max-h-80 overflow-y-auto space-y-3"
        >
          <!-- Search Input -->
          <div class="relative">
            <input
              v-model="countrySearchKw"
              type="text"
              :placeholder="$t('orderConfirm.searchCountryPlaceholder')"
              class="w-full bg-white/5 border border-white/15 rounded-xl pl-3.5 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ffd700]"
            />
          </div>

          <!-- Country List -->
          <div class="space-y-1">
            <div
              v-for="c in filteredCheckoutCountries"
              :key="c.code"
              class="flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all hover:bg-white/8"
              :class="selectedCountry?.code === c.code ? 'bg-[#ffd700]/10 text-white' : 'text-zinc-300'"
              @click="onSelectCountry(c)"
            >
              <div class="flex items-center gap-3">
                <div class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0" :class="selectedCountry?.code === c.code ? 'border-[#ffd700]' : 'border-white/30'">
                  <div v-if="selectedCountry?.code === c.code" class="w-2.5 h-2.5 rounded-full bg-[#ffd700]"></div>
                </div>
                <span class="text-xl leading-none">{{ c.flag }}</span>
                <div>
                  <div class="text-xs font-bold text-white">{{ c.name }}</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5">{{ c.payCurrency }} ({{ getCurrencyName(c.payCurrency) }})</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. Payment Method Selector (支付方式 - 原型 UI 卡片) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-4 flex items-center gap-2">
          <span>{{ $t('orderConfirm.payMethodTitle') }}</span>
        </div>
        <div v-if="paymentMethods.length > 0">
          <div
            v-for="method in paymentMethods"
            :key="method.key"
            class="flex items-center gap-3.5 p-3.5 border rounded-xl cursor-pointer mb-2.5 last:mb-0 transition-all"
            :class="selectedPayment === method.key ? 'border-[#ffd700]/50 bg-[#ffd700]/10' : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/5'"
            @click="onSelectPaymentMethod(method.key)"
          >
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center text-base font-extrabold text-white shrink-0 overflow-hidden"
              :style="{ background: method.color }"
            >
              <img v-if="method.isImageIcon" :src="method.icon" class="w-full h-full object-cover" />
              <span v-else>{{ method.icon }}</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white flex items-center gap-2">
                {{ method.name }}
                <!-- 从平台账户直接扣款的方式（余额）才提示余额够不够；按属性判不按方式码 -->
                <span v-if="method.requiresPaymentPassword" class="text-[11px] text-[#ffd700] font-normal">{{ $t('orderConfirm.balanceNote', { balance: (userBalance / 100).toFixed(2) }) }}</span>
              </div>
              <div class="text-xs text-zinc-500">{{ method.desc }}</div>
            </div>
            <div
              class="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all"
              :class="selectedPayment === method.key ? 'border-[#ffd700]' : 'border-white/20'"
            >
              <div
                v-if="selectedPayment === method.key"
                class="w-2.5 h-2.5 rounded-full bg-[#ffd700]"
              />
            </div>
          </div>
        </div>
        <div v-else class="text-center py-6 text-xs text-zinc-500">
          {{ $t('orderConfirm.noPayMethods') }}
        </div>
      </div>

      <!-- 5. Coupon Selection (优惠券 - listOrderCoupons) - 登录用户才显示 -->
      <div
        v-if="!isGuest"
        class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 cursor-pointer hover:border-[#ffd700]/30 transition-all"
        @click="showCouponModal = true"
      >
        <div class="flex justify-between items-center">
          <span class="text-sm text-white font-semibold flex items-center gap-2">
            <span>{{ $t('orderConfirm.couponTitle') }}</span>
          </span>
          <div class="flex items-center gap-2">
            <span
              v-if="selectedCoupon"
              class="text-xs px-2.5 py-1 rounded-full bg-[#ffd700]/15 text-[#ffd700] border border-[#ffd700]/30 font-semibold"
            >
              -{{ selectedCoupon.name }} (${{ selectedCoupon.value.toFixed(2) }})
            </span>
            <span v-else class="text-xs text-zinc-400">
              {{ availableCoupons.length > 0 ? $t('orderConfirm.couponAvailableCount', { count: availableCoupons.length }) : $t('orderConfirm.noCouponAvailable') }}
            </span>
          </div>
        </div>
      </div>

      <!-- 6. Price Detail Breakdown (费用明细 - previewCheckout 驱动) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-4">{{ $t('orderConfirm.feeDetailTitle') }}</div>
        <div class="flex justify-between py-1.5 text-sm text-zinc-400">
          <span>{{ $t('orderConfirm.productTotal') }}</span>
          <span>${{ subtotal.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between py-1.5 text-sm text-zinc-400">
          <span>{{ $t('orderConfirm.couponDiscount') }}</span>
          <span class="text-green-400">-${{ couponDiscount.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between pt-3 mt-2 border-t border-white/10">
          <span class="text-sm text-zinc-300 font-semibold">{{ $t('orderConfirm.payableAmount') }}</span>
          <span class="text-2xl font-extrabold text-[#ffd700]">${{ finalTotal.toFixed(2) }}</span>
        </div>
      </div>

      <!-- 7. Buyer Remark (订单备注) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-3">{{ $t('orderConfirm.orderRemarkTitle') }}</div>
        <textarea
          v-model="remark"
          rows="2"
          :placeholder="$t('orderConfirm.orderRemarkPlaceholder')"
          class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ffd700]"
        />
      </div>

      <!-- 8. Notify Email (通知邮箱) - 游客必填，已登录选填 -->
      <div
        class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5"
        :class="isGuest ? 'border-[#ffd700]/25' : ''"
      >
        <div class="text-[15px] font-bold text-white mb-1 flex items-center gap-2">
          <UIcon name="i-heroicons-envelope" class="w-4 h-4 text-[#ffd700]" />
          <span>{{ $t('orderConfirm.notifyEmailTitle') }}</span>
          <span v-if="isGuest" class="text-red-400 text-xs font-normal ml-1">{{ $t('common.required') }}</span>
          <span v-else class="text-zinc-500 text-xs font-normal ml-1">{{ $t('common.optional') }}</span>
        </div>
        <p class="text-xs text-zinc-500 mb-3">{{ $t('orderConfirm.notifyEmailDesc') }}</p>
        <input
          v-model="notifyEmail"
          type="email"
          :placeholder="$t('orderConfirm.notifyEmailPlaceholder')"
          class="w-full bg-white/5 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none transition-colors"
          :class="isGuest ? 'border-[#ffd700]/40 focus:border-[#ffd700]' : 'border-white/10 focus:border-[#ffd700]/60'"
        />
        <div v-if="isGuest" class="mt-3 p-3 bg-amber-500/10 border border-amber-500/25 rounded-xl flex items-start gap-2 text-xs text-amber-400">
          <UIcon name="i-heroicons-information-circle" class="w-4 h-4 shrink-0 mt-0.5" />
          <span>{{ $t('orderConfirm.guestEmailNotice') }}</span>
        </div>
      </div>
    </div>

    <!-- Bottom Submit Bar -->
    <div class="fixed bottom-0 left-0 right-0 bg-[#0a0a0f]/95 backdrop-blur-xl border-t border-white/10 px-5 py-4 z-40">
      <div class="max-w-[720px] mx-auto flex items-center justify-between gap-4">
        <div class="flex items-baseline gap-1.5">
          <span class="text-xs text-zinc-400">{{ $t('orderConfirm.totalPayable') }}</span>
          <span class="text-2xl font-extrabold text-[#ffd700]">${{ finalTotal.toFixed(2) }}</span>
          <span class="text-xs text-zinc-400 font-normal">({{ localPayCurrencySymbol }} {{ localPayAmountFormatted }})</span>
        </div>
        <button
          class="px-8 h-12 bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] rounded-xl text-base font-extrabold cursor-pointer hover:shadow-[0_6px_20px_rgba(255,215,0,0.35)] hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          :disabled="submitting"
          @click="handleConfirmPay"
        >
          <span v-if="submitting" class="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
          <span v-else>{{ $t('orderConfirm.confirmPay') }}</span>
        </button>
      </div>
    </div>

    <!-- Coupon Selection Modal -->
    <UModal v-model:open="showCouponModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-ticket" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('orderConfirm.selectCouponModalTitle') }}
          </h3>
          <button
            class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
            @click="showCouponModal = false"
          >
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>

      <template #body>
        <div v-if="availableCoupons.length > 0" class="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          <!-- 不使用券选项 -->
          <div
            class="flex items-center justify-between p-3 border rounded-xl cursor-pointer transition-all"
            :class="!selectedCoupon ? 'border-[#ffd700] bg-[#ffd700]/10 text-[#ffd700]' : 'border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300'"
            @click="selectCoupon(null)"
          >
            <span class="text-xs font-semibold">{{ $t('orderConfirm.doNotUseCoupon') }}</span>
            <UIcon v-if="!selectedCoupon" name="i-heroicons-check" class="w-4 h-4 text-[#ffd700]" />
          </div>

          <div
            v-for="c in availableCoupons"
            :key="c.id"
            class="flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all"
            :class="selectedCoupon?.id === c.id ? 'border-[#ffd700] bg-[#ffd700]/10' : 'border-white/10 bg-white/5 hover:bg-white/10'"
            @click="selectCoupon(c)"
          >
            <div class="w-16 h-12 rounded-lg bg-gradient-to-br from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] flex items-center justify-center font-extrabold text-base shrink-0">
              ${{ c.value }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-xs font-bold text-white truncate">{{ c.name }}</div>
              <div class="text-[11px] text-zinc-400 mt-0.5">{{ c.condition }}</div>
            </div>
            <UIcon v-if="selectedCoupon?.id === c.id" name="i-heroicons-check" class="w-5 h-5 text-[#ffd700] shrink-0" />
          </div>
        </div>

        <div v-else class="text-center py-6 text-xs text-zinc-400 flex flex-col items-center gap-2">
          <UIcon name="i-heroicons-ticket" class="w-8 h-8 text-zinc-600" />
          {{ $t('orderConfirm.noAvailableCoupons') }}
        </div>
      </template>
    </UModal>

    <!-- 支付密码：只有 requiresPaymentPassword 的方式才会走到这里 -->
    <UModal v-model:open="showPayPasswordModal" :ui="{ content: 'max-w-sm' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-lock-closed" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('orderConfirm.payPasswordTitle') }}
          </h3>
          <button
            class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
            @click="showPayPasswordModal = false"
          >
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>

      <template #body>
        <div class="space-y-3">
          <p class="text-[11px] text-zinc-400">{{ $t('orderConfirm.payPasswordHint') }}</p>
          <UInput
            v-model="payPassword"
            type="password"
            inputmode="numeric"
            maxlength="6"
            :placeholder="$t('orderConfirm.payPasswordPlaceholder')"
            size="lg"
            class="w-full"
            @keyup.enter="confirmPasswordPay"
          />
          <UButton
            block
            size="lg"
            color="primary"
            :loading="payingWithPassword"
            :disabled="payPassword.length < 6"
            @click="confirmPasswordPay"
          >
            {{ $t('orderConfirm.payPasswordConfirm') }}
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { DescriptorField, ElementOption, SkuInfo } from '~/generated/api/consumer_bff.pb'

definePageMeta({ layout: 'blank' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const productApi = useProductApi()
const orderApi = useOrderApi()
const balanceApi = useBalanceApi()
const authStore = useAuthStore()
const regionLangStore = useRegionLangStore()
const toast = useToast()

const loading = ref(true)
const submitting = ref(false)

/** 游客判断：未登录时为 true */
const isGuest = computed(() => !authStore.token)

const items = ref<any[]>([])
const gameAccount = ref('')
const selectedServer = ref('亚服')
const isEditingAccount = ref(false)
const emailInput = ref('')
const remark = ref('')
/** 通知邮箱：游客必填（用于接收订单/卡密邮件），已登录用户预填账号邮箱、选填 */
const notifyEmail = ref('')
const dynamicElements = ref<Record<string, string>>({})
const descriptorFields = ref<DescriptorField[]>([])
const elementOptionsMap = ref<Record<string, ElementOption[]>>({})

// Country/Region Selector
const checkoutCountries = ref<any[]>([])
const selectedCountry = ref<any>(null)
const showCountryDropdown = ref(false)
const countrySearchKw = ref('')

// Coupon State
const showCouponModal = ref(false)
const selectedCoupon = ref<any | null>(null)
const availableCoupons = ref<any[]>([])

// Payment & Balance State
const selectedPayment = ref('')
const userBalance = ref(0) // cents

// 支付密码弹窗：哪些方式需要它由后端返回的 requiresPaymentPassword 决定
const showPayPasswordModal = ref(false)
const payPassword = ref('')
const payingWithPassword = ref(false)
/** 建单后暂存，等用户输完密码再发起 */
const pendingOrderNo = ref('')
const currentMethod = computed(() =>
  paymentMethods.value.find(m => m.key === selectedPayment.value),
)
const paymentMethods = ref<any[]>([])

// Preview Checkout Response
const previewResult = ref<any>(null)

function getFieldLabel(atomCode: string): string {
  const map: Record<string, string> = {
    ACCOUNT: t('orderConfirm.atomAccount'),
    SERVER: t('orderConfirm.atomServer'),
    REGION: t('orderConfirm.atomRegion'),
    EMAIL: t('orderConfirm.atomEmail'),
    ROLE_ID: t('orderConfirm.atomRoleId'),
    CHARACTER_NAME: t('orderConfirm.atomCharacterName'),
    PLAYER_TAG: t('orderConfirm.atomPlayerTag'),
  }
  return map[atomCode] || atomCode
}

function getFieldPlaceholder(atomCode: string): string {
  if (atomCode === 'ACCOUNT') return t('orderConfirm.phAccount')
  if (atomCode === 'EMAIL') return t('orderConfirm.phEmail')
  if (atomCode === 'SERVER') return t('orderConfirm.phServer')
  if (atomCode === 'ROLE_ID') return t('orderConfirm.phRoleId')
  return t('orderConfirm.phDefault', { label: getFieldLabel(atomCode) })
}

interface ActiveFieldItem {
  atomCode: string;
  label: string;
  required: boolean;
  control: string;
}

const activeFields = computed<ActiveFieldItem[]>(() => {
  if (descriptorFields.value.length > 0) {
    return descriptorFields.value.map(f => ({
      atomCode: f.atomCode,
      label: getFieldLabel(f.atomCode),
      required: f.required,
      control: f.control,
    }))
  }

  // Fallback: build from dynamicElements or query parameters
  const list: ActiveFieldItem[] = []
  const allKeys = new Set<string>([
    ...Object.keys(dynamicElements.value),
    ...(route.query.account ? ['ACCOUNT'] : []),
    ...(route.query.email ? ['EMAIL'] : []),
    ...(route.query.server ? ['SERVER'] : []),
  ])

  if (allKeys.size === 0) {
    list.push({ atomCode: 'EMAIL', label: t('orderConfirm.atomEmail'), required: true, control: 'TEXT' })
    return list
  }

  allKeys.forEach(key => {
    list.push({
      atomCode: key,
      label: getFieldLabel(key),
      required: key === 'ACCOUNT' || key === 'EMAIL',
      control: key === 'SERVER' || key === 'REGION' ? 'SELECT' : 'TEXT',
    })
  })

  return list
})

function getFieldValue(atomCode: string): string {
  if (atomCode === 'ACCOUNT') return gameAccount.value
  if (atomCode === 'EMAIL') return emailInput.value
  if (atomCode === 'SERVER') return selectedServer.value
  return dynamicElements.value[atomCode] || ''
}

function setFieldValue(atomCode: string, val: string) {
  if (atomCode === 'ACCOUNT') gameAccount.value = val
  else if (atomCode === 'EMAIL') emailInput.value = val
  else if (atomCode === 'SERVER') selectedServer.value = val
  dynamicElements.value[atomCode] = val
}

const defaultFlagMap: Record<string, string> = {
  HK: '🇭🇰', CN: '🇨🇳', TW: '🇹🇼', MO: '🇲🇴', JP: '🇯🇵', KR: '🇰🇷',
  ID: '🇮🇩', MY: '🇲🇾', PH: '🇵🇭', TH: '🇹🇭', VN: '🇻🇳', SG: '🇸🇬',
  US: '🇺🇸', GB: '🇬🇧', AU: '🇦🇺', CA: '🇨🇦', DE: '🇩🇪', FR: '🇫🇷',
}

const currencySymbolMap: Record<string, string> = {
  PHP: '₱', MYR: 'RM', THB: '฿', VND: '₫', SGD: 'S$', CNY: '¥', HKD: 'HK$',
  TWD: 'NT$', JPY: '¥', KRW: '₩', USD: '$', IDR: 'Rp', GBP: '£', EUR: '€',
  AUD: 'A$', CAD: 'C$',
}

const currencyNameMap: Record<string, string> = {
  PHP: 'PHP', MYR: 'MYR', THB: 'THB', VND: 'VND',
  SGD: 'SGD', CNY: 'CNY', HKD: 'HKD', TWD: 'TWD',
  JPY: 'JPY', KRW: 'KRW', USD: 'USD', IDR: 'IDR',
  GBP: 'GBP', EUR: 'EUR', AUD: 'AUD', CAD: 'CAD',
}

function getCurrencyName(code?: string): string {
  if (!code) return ''
  return currencyNameMap[code] || code
}

function getFieldOptions(field: any) {
  const opts = elementOptionsMap.value[field.atomCode] || []
  if (opts.length > 0) {
    return opts.map((opt: any) => ({ label: opt.nativeName || opt.value, value: opt.value }))
  }
  if (field.atomCode === 'SERVER' || field.atomCode === 'REGION') {
    return [
      { label: 'Asia', value: '亚服' },
      { label: 'China', value: '国服' },
      { label: 'America', value: '美服' },
      { label: 'Europe', value: '欧服' },
      { label: 'HK/TW/MO', value: '港澳台服' },
    ]
  }
  return []
}

const filteredCheckoutCountries = computed(() => {
  if (!countrySearchKw.value.trim()) return checkoutCountries.value
  const kw = countrySearchKw.value.toLowerCase().trim()
  return checkoutCountries.value.filter(c =>
    c.name.toLowerCase().includes(kw) ||
    c.code.toLowerCase().includes(kw) ||
    (c.payCurrency && c.payCurrency.toLowerCase().includes(kw))
  )
})

const subtotal = computed(() => {
  if (previewResult.value?.subtotalAmount) {
    return Number(previewResult.value.subtotalAmount) / 100
  }
  return items.value.reduce((sum, i) => sum + (i.price || 0) * (i.quantity || 1), 0)
})

const couponDiscount = computed(() => {
  if (previewResult.value?.discountAmount) {
    return Number(previewResult.value.discountAmount) / 100
  }
  return selectedCoupon.value ? selectedCoupon.value.value : 0
})

const finalTotal = computed(() => {
  if (previewResult.value?.payableAmount) {
    return Number(previewResult.value.payableAmount) / 100
  }
  return Math.max(0, subtotal.value - couponDiscount.value)
})

const localPayAmountFormatted = computed(() => {
  if (previewResult.value?.payAmount) {
    return (Number(previewResult.value.payAmount) / 100).toFixed(2)
  }
  return finalTotal.value.toFixed(2)
})

const localPayCurrencySymbol = computed(() => {
  const curr = previewResult.value?.payCurrency || selectedCountry.value?.payCurrency || 'USD'
  return currencySymbolMap[curr] || curr
})

/** 1. 列表国家选择器 API (listCheckoutCountries) */
async function fetchCheckoutCountries() {
  try {
    const res = await orderApi.listCheckoutCountries()
    if (res.items && res.items.length > 0) {
      checkoutCountries.value = res.items.map(c => ({
        code: c.code,
        name: c.name,
        payCurrency: c.payCurrency,
        flag: defaultFlagMap[c.code] || '🌐',
      }))
      const curCode = (route.query.countryCode as string) || (route.query.region as string) || regionLangStore.region || 'US'
      selectedCountry.value = checkoutCountries.value.find(c => c.code === curCode) || checkoutCountries.value[0]
    }
  } catch {
    checkoutCountries.value = []
  }
}

/** 2. 本单可用支付方式 API (listPayMethods) */
async function fetchPayMethods(countryCode?: string) {
  try {
    const code = countryCode || selectedCountry.value?.code || regionLangStore.region
    const payRes = await orderApi.listPayMethods(code)
    if (payRes.items && payRes.items.length > 0) {
      paymentMethods.value = payRes.items.map((m: any) => ({
        key: m.methodCode || m.code,
        name: m.name || m.title || m.methodCode,
        icon: m.icon?.url ? m.icon.url : (m.name?.charAt(0) || '💳'),
        isImageIcon: !!m.icon?.url,
        desc: m.payCurrency ? `${m.payCurrency}` : '',
        // 后端给的属性：要不要先验支付密码（余额这类从平台账户直接扣款的方式为 true）。
        // 一律读这个字段，不要按方式码判——后端返的是大写码，此前四处判断拿小写
        // 'balance' 去比，全部落空。运营新建方式时前端也不需要跟着改。
        requiresPaymentPassword: !!m.requiresPaymentPassword,
        // 配色按方式码硬判是坏的：后端返大写码，小写分支永远命中不了，全部落到默认色；
        // 运营新建的方式也不可能在这张表里。统一用默认色，品牌色由后端图标承载。
        color: '#00AAD2'
      }))
      if (!selectedPayment.value || !paymentMethods.value.some(p => p.key === selectedPayment.value)) {
        selectedPayment.value = paymentMethods.value[0]?.key || ''
      }
    } else {
      paymentMethods.value = []
    }
  } catch {
    paymentMethods.value = []
  }
}

/** 3. 本单可用券列表 API (listOrderCoupons)，游客跳过 */
async function fetchOrderCoupons() {
  if (items.value.length === 0 || isGuest.value) return
  try {
    const couponRes = await orderApi.listOrderCoupons({
      items: items.value.map(i => ({
        productId: i.productId,
        skuId: i.skuId || i.productId,
        qty: i.quantity || 1,
      })),
    })
    if (couponRes.items && couponRes.items.length > 0) {
      availableCoupons.value = couponRes.items.map((c: any) => ({
        id: c.userCouponId || c.couponId,
        userCouponId: c.userCouponId,
        name: c.title || c.name || t('orderConfirm.couponTitle'),
        value: Number(c.valueAmount || 0) / 100,
        condition: Number(c.thresholdAmount || 0) > 0
          ? t('coupons.minSpend', { amount: `$${(Number(c.thresholdAmount) / 100).toFixed(2)}` })
          : t('coupons.noThreshold'),
      }))
    } else {
      availableCoupons.value = []
    }
  } catch {
    availableCoupons.value = []
  }
}

/** 带 orderNo 进来 = 复用一张已建好的订单（从订单详情「去支付」跳回来的），不是新下单 */
const isExistingOrder = computed(() => !!(route.query.orderNo || route.query.orderId))

/**
 * 已建订单：金额直接取订单自己的，不重算。
 *
 * 【为什么不能重算】previewCheckout 是拿 items + 当前选中的券现算的，而这张单下单时用的
 * 券、汇率、当时的价格都已经定死在订单上了。重算出来的数会跟实际扣款对不上——用了券的
 * 订单尤其明显：页面显示原价、实际按折后价扣，用户会以为被多扣了。
 * 钱是按 orderNo 扣的、不会扣错，但展示不能骗人。
 */
async function loadExistingOrderAmounts(orderNo: string) {
  try {
    const d: any = await orderApi.getOrderDetail(orderNo)
    previewResult.value = {
      subtotalAmount: d?.brief?.totalAmount,
      discountAmount: d?.discountAmount ?? d?.couponDiscountAmount ?? 0,
      payableAmount: d?.brief?.totalAmount,
      currency: d?.brief?.totalCurrency,
      payAmount: d?.payAmount,
      payCurrency: d?.payCurrency,
    }
  } catch {
    // 拿不到就退回重算——比整页没有金额强，差异只在用了券的单上。
    await triggerPreviewCheckout()
  }
}

/** 4. 结算预览 API (previewCheckout) */
async function triggerPreviewCheckout() {
  // 已建订单的金额已经定死，不能用当前选中的券去重算（见 loadExistingOrderAmounts）。
  if (isExistingOrder.value) return
  if (items.value.length === 0) return
  try {
    const res = await orderApi.previewCheckout({
      items: items.value.map(i => ({
        productId: i.productId,
        skuId: i.skuId || i.productId,
        qty: i.quantity || 1,
      })),
      userCouponId: selectedCoupon.value?.userCouponId || selectedCoupon.value?.id || '',
      countryCode: selectedCountry.value?.code || 'US',
      methodCode: selectedPayment.value || '',
    })
    previewResult.value = res
  } catch {
    previewResult.value = null
  }
}

async function onSelectCountry(country: any) {
  selectedCountry.value = country
  showCountryDropdown.value = false
  await fetchPayMethods(country.code)
  await triggerPreviewCheckout()
}

async function onSelectPaymentMethod(methodKey: string) {
  selectedPayment.value = methodKey
  await triggerPreviewCheckout()
}

async function selectCoupon(coupon: any | null) {
  selectedCoupon.value = coupon
  showCouponModal.value = false
  await triggerPreviewCheckout()
}

async function loadData() {
  loading.value = true

  // Auto fill account, email & server from query or auth user
  gameAccount.value = (route.query.account as string) || authStore.user?.phone || ''
  emailInput.value = (route.query.email as string) || authStore.user?.email || ''
  selectedServer.value = (route.query.server as string) || '亚服'
  // 通知邮箱预填：已登录取 profile 邮箱，游客留空待用户手动填写
  notifyEmail.value = authStore.user?.email || (route.query.notifyEmail as string) || ''

  // 订单详情页把需要支付密码的方式（余额）转过来时会带上原单的方式码，
  // 这里先认下来，否则 fetchPayMethods 的"没选就默认第一个"会把它顶掉，
  // 用户以为在付余额，实际选中的是列表里的第一个三方渠道。
  if (route.query.methodCode) {
    selectedPayment.value = route.query.methodCode as string
  }

  if (route.query.elements) {
    try {
      const parsed = JSON.parse(route.query.elements as string)
      dynamicElements.value = parsed
      if (parsed.ACCOUNT && !gameAccount.value) gameAccount.value = parsed.ACCOUNT
      if (parsed.EMAIL && !emailInput.value) emailInput.value = parsed.EMAIL
      if (parsed.SERVER && !selectedServer.value) selectedServer.value = parsed.SERVER
    } catch {}
  }

  const productId = route.query.productId as string
  const skuId = route.query.skuId as string
  const qty = Number(route.query.quantity || 1)

  if (productId) {
    try {
      const [detail, elementDescRes] = await Promise.all([
        productApi.getProductDetail(productId),
        productApi.getOrderElementDescriptor(productId).catch(() => null),
      ])

      if (elementDescRes && elementDescRes.fields && elementDescRes.fields.length > 0) {
        descriptorFields.value = elementDescRes.fields
        for (const field of elementDescRes.fields) {
          if (field.optionsMode === 'LOOKUP') {
            try {
              const optRes = await productApi.getElementOptions(productId, field.atomCode)
              if (optRes && optRes.items && optRes.items.length > 0) {
                elementOptionsMap.value[field.atomCode] = optRes.items
                if (!getFieldValue(field.atomCode)) {
                  setFieldValue(field.atomCode, optRes.items[0]?.value || '')
                }
              }
            } catch {}
          }
        }
      } else {
        descriptorFields.value = []
      }

      let targetSku: SkuInfo | undefined
      if (detail.skus && detail.skus.length > 0) {
        targetSku = detail.skus.find(s => s.skuId === skuId) || detail.skus[0]
      }
      const priceVal = targetSku ? Number(targetSku.priceAmount) / 100 : Number((detail as any).minPrice || 0) / 100

      items.value = [
        {
          productId: detail.productId,
          skuId: targetSku?.skuId || skuId || detail.productId,
          name: detail.name,
          spec: targetSku?.specName || t('common.standardSpec'),
          price: priceVal,
          quantity: qty,
          image: detail.coverImageUrl || '/logo.png',
        }
      ]
    } catch {
      items.value = []
    }
  } else {
    items.value = []
  }

  // Auto toggle editing mode if any required active field is empty
  const hasEmptyRequired = activeFields.value.some(f => f.required && !getFieldValue(f.atomCode))
  if (hasEmptyRequired) {
    isEditingAccount.value = true
  } else {
    isEditingAccount.value = false
  }

  // 并行调用结算接口：游客跳过优惠券与余额查询
  await Promise.all([
    fetchCheckoutCountries(),
    fetchPayMethods(),
    fetchOrderCoupons(), // 内部已判断游客跳过
    (async () => {
      if (isGuest.value) return // 游客无余额
      try {
        const balRes = await balanceApi.getBalance()
        if (balRes && (balRes as any).balanceAmount !== undefined) {
          userBalance.value = Number((balRes as any).balanceAmount)
        }
      } catch {}
    })()
  ])

  // 如果已存在 orderNo，检查其状态，已支付则直接跳转成功页
  const existingOrderNo = (route.query.orderNo as string) || (route.query.orderId as string) || ''
  if (existingOrderNo) {
    try {
      const detail = await orderApi.getOrderDetail(existingOrderNo)
      const st = (detail?.brief?.status || (detail as any)?.status || '').toUpperCase()
      if (st === 'PAID' || st === 'DELIVERED' || st === 'COMPLETED' || st === 'SUCCESS') {
        router.replace(`/payment-result?orderNo=${existingOrderNo}&status=success`)
        return
      }
    } catch {}
  }

  // 金额：已建订单直接用它自己的（下单时定死的券/汇率/价格），新单才走结算预览重算。
  const existingNo = (route.query.orderNo as string) || (route.query.orderId as string) || ''
  await (existingNo ? loadExistingOrderAmounts(existingNo) : triggerPreviewCheckout())

  loading.value = false
}

/** 5. 提交订单 API (createOrder) */
async function handleConfirmPay() {
  for (const field of activeFields.value) {
    if (field.required && !getFieldValue(field.atomCode)) {
      toast.add({ title: t('orderConfirm.pleaseFillField', { label: field.label }), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
      return
    }
  }

  // 游客必须填写通知邮箱（用于接收卡密邮件）
  if (isGuest.value && !notifyEmail.value.trim()) {
    toast.add({ title: t('orderConfirm.notifyEmailRequired'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }

  submitting.value = true
  try {
    // pendingOrderNo：上一次点击已经建过单了（比如弹出密码框后用户又把它关掉）。
    // 不复用的话，每关一次密码框再点一次支付就多出一张待付款订单。
    const existingNo = (route.query.orderNo as string) || (route.query.orderId as string) || pendingOrderNo.value || ''
    let orderNo = existingNo

    if (!orderNo) {
      const orderRes = await orderApi.createOrder({
        productId: items.value[0]?.productId || '',
        skuId: items.value[0]?.skuId || '',
        quantity: items.value[0]?.quantity || 1,
        accountInfo: gameAccount.value || emailInput.value,
        email: emailInput.value || authStore.user?.email || '',
        region: selectedCountry.value?.code || 'US',
        paymentMethod: selectedPayment.value,
        couponId: selectedCoupon.value?.userCouponId || selectedCoupon.value?.id || '',
        userCouponId: selectedCoupon.value?.userCouponId || selectedCoupon.value?.id || '',
        remark: remark.value,
        clientToken: 'ORD-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        countryCode: selectedCountry.value?.code || 'US',
        // notifyEmail：游客填写的通知邮箱；已登录用户可选填（空则后端取账号邮箱）
        notifyEmail: notifyEmail.value.trim() || undefined,
        items: items.value.map(i => ({
          productId: i.productId,
          skuId: i.skuId || i.productId,
          qty: i.quantity,
          elementValues: JSON.stringify({
            account: gameAccount.value,
            server: selectedServer.value,
            email: emailInput.value,
            ...dynamicElements.value,
          }),
        })),
      })

      orderNo = orderRes.orderNo || orderRes.orderId || ('ORD' + Date.now())
    }

    pendingOrderNo.value = orderNo

    // 要验支付密码的方式先收密码再发起；其余方式直接发起。
    // 【不再按方式码分流】余额在后端已经是一个普通支付方式（走 internal 适配器），
    // 和三方支付共用同一个发起端点。此前这里判 selectedPayment === 'balance'，
    // 而后端返的是大写 BALANCE，条件永不成立——选了余额照样去调三方支付然后报错。
    if (currentMethod.value?.requiresPaymentPassword) {
      payPassword.value = ''
      showPayPasswordModal.value = true
      return
    }
    try {
      await doInitiatePayment(orderNo)
    } catch (err: any) {
      // 单已经建出来了，这里失败的是发起支付。报成"建单失败"会误导用户重新下单，
      // 结果是多一张待付款订单。
      toast.add({ title: t('orderDetail.payInitFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
    }
  } catch (err: any) {
    toast.add({ title: t('orderConfirm.createOrderFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    submitting.value = false
  }
}

/**
 * 发起支付（所有方式共用）。
 *
 * 余额与三方支付走的是同一个端点：后端选路命中「平台内部账户」这条渠道后，
 * internal 适配器当场扣钱包并返回 clientActionType=none，所以这里不需要任何
 * 针对余额的分支——没有跳转地址就直接去结果页。
 */
async function doInitiatePayment(orderNo: string, paymentPassword?: string) {
  const payInit = await orderApi.initiatePayment(orderNo, {
    orderNo,
    methodCode: selectedPayment.value,
    countryCode: selectedCountry.value?.code || 'US',
    returnUrl: window.location.origin + '/payment-result?orderNo=' + orderNo + '&status=success',
    ...(paymentPassword ? { paymentPassword } : {}),
  })

  // 内部账户支付当场完成，没有 clientActionPayload：直接去结果页，
  // 不必走 payment-processing 轮询。
  if (payInit?.clientActionPayload) {
    window.open(payInit.clientActionPayload, '_blank')
    router.push(`/payment-processing?orderNo=${orderNo}&paymentNo=${payInit.paymentNo || ''}`)
    return
  }
  router.push(`/payment-result?orderNo=${orderNo}&status=success`)
}

/** 密码弹窗确认：带着密码走同一条发起路径 */
async function confirmPasswordPay() {
  const orderNo = pendingOrderNo.value
  if (!orderNo || payPassword.value.length < 6) return
  payingWithPassword.value = true
  try {
    await doInitiatePayment(orderNo, payPassword.value)
    showPayPasswordModal.value = false
  } catch (err: any) {
    // 密码错 / 锁定 / 余额不足的 reason 由后端给，这里原样展示
    toast.add({ title: t('orderConfirm.balancePayFailed'), description: err.message || t('orderConfirm.balancePayFailedDesc'), color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    payingWithPassword.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
</style>
