<template>
  <div class="min-h-screen bg-[#0a0a0f] text-white pb-28">
    <PageHeader title="确认订单" back="/products" />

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
            <span>充值信息确认</span>
          </span>
          <button
            v-if="!isEditingAccount"
            class="text-xs text-[#ffd700] hover:underline flex items-center gap-1 cursor-pointer"
            @click="isEditingAccount = true"
          >
            <span>编辑信息</span>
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
              {{ getFieldValue(field.atomCode) || '未填写' }}
            </span>
          </div>

          <!-- Bottom Warning Banner inside card -->
          <div class="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-center text-xs text-amber-400 flex items-center justify-between gap-2">
            <span class="flex items-center gap-1">
              <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 shrink-0" />
              <span>请确认充值信息正确，充值将发送至上述信息，无法撤回</span>
            </span>
            <button class="text-xs text-[#ffd700] font-bold hover:underline shrink-0 cursor-pointer" @click="isEditingAccount = true">
              返回修改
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
                :placeholder="field.required ? '请选择' : '请选择 (可选)'"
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
            保存并确认信息
          </button>
        </div>
      </div>

      <!-- 2. Product Info Card (商品信息 - 原型 UI 卡片) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-4 flex items-center gap-2">
          <span>商品信息</span>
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
              <div class="text-xs text-zinc-500 mt-0.5">小计: ${{ ((item.price || 0) * (item.quantity || 1)).toFixed(2) }}</div>
            </div>
            <div class="text-right shrink-0">
              <span class="text-xs text-zinc-500">×{{ item.quantity }}</span>
            </div>
          </div>

          <!-- Bottom In-Stock Banner matching prototype -->
          <div class="p-2.5 px-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <UIcon name="i-heroicons-check-circle" class="w-4 h-4 text-emerald-400" />
            <span>有货</span>
          </div>
        </div>
      </div>

      <!-- 3. Country/Region Selector (选择国家/地区 - 原型 UI 卡片) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 relative">
        <div class="text-[15px] font-bold text-white mb-3 flex items-center gap-2">
          <span>选择国家/地区</span>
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
              <div class="text-sm font-bold text-white">{{ selectedCountry?.name || '选择国家/地区' }}</div>
              <div class="text-xs text-zinc-400 mt-0.5">
                {{ selectedCountry?.payCurrency ? `${selectedCountry.payCurrency} (${getCurrencyName(selectedCountry.payCurrency)})` : '请选择结算国家' }}
              </div>
            </div>
          </div>
          <UIcon :name="showCountryDropdown ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'" class="w-5 h-5 text-[#ffd700]" />
        </div>

        <!-- Local Price Banner -->
        <div class="mt-3 p-3 bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-xl flex items-center justify-between text-xs">
          <span class="text-zinc-300 font-medium flex items-center gap-1.5">
            <span>当地价格:</span>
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
              placeholder="搜索国家/地区..."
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
          <span>支付方式</span>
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
                <span v-if="method.key === 'balance'" class="text-[11px] text-[#ffd700] font-normal">(余额 ${{ (userBalance / 100).toFixed(2) }})</span>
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
          所选国家/地区暂无可用支付方式
        </div>
      </div>

      <!-- 5. Coupon Selection (优惠券 - listOrderCoupons) -->
      <div
        class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 cursor-pointer hover:border-[#ffd700]/30 transition-all"
        @click="showCouponModal = true"
      >
        <div class="flex justify-between items-center">
          <span class="text-sm text-white font-semibold flex items-center gap-2">
            <span>优惠券</span>
          </span>
          <div class="flex items-center gap-2">
            <span
              v-if="selectedCoupon"
              class="text-xs px-2.5 py-1 rounded-full bg-[#ffd700]/15 text-[#ffd700] border border-[#ffd700]/30 font-semibold"
            >
              -{{ selectedCoupon.name }} (${{ selectedCoupon.value.toFixed(2) }})
            </span>
            <span v-else class="text-xs text-zinc-400">
              {{ availableCoupons.length > 0 ? `${availableCoupons.length} 张可用 ›` : '无可用券 ›' }}
            </span>
          </div>
        </div>
      </div>

      <!-- 6. Price Detail Breakdown (费用明细 - previewCheckout 驱动) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-4">费用明细</div>
        <div class="flex justify-between py-1.5 text-sm text-zinc-400">
          <span>商品总额</span>
          <span>${{ subtotal.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between py-1.5 text-sm text-zinc-400">
          <span>优惠券抵扣</span>
          <span class="text-green-400">-${{ couponDiscount.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between pt-3 mt-2 border-t border-white/10">
          <span class="text-sm text-zinc-300 font-semibold">应付金额</span>
          <span class="text-2xl font-extrabold text-[#ffd700]">${{ finalTotal.toFixed(2) }}</span>
        </div>
      </div>

      <!-- 7. Buyer Remark (订单备注) -->
      <div class="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
        <div class="text-[15px] font-bold text-white mb-3">订单备注</div>
        <textarea
          v-model="remark"
          rows="2"
          placeholder="选填，如有特殊需求请备注"
          class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ffd700]"
        />
      </div>
    </div>

    <!-- Bottom Submit Bar -->
    <div class="fixed bottom-0 left-0 right-0 bg-[#0a0a0f]/95 backdrop-blur-xl border-t border-white/10 px-5 py-4 z-40">
      <div class="max-w-[720px] mx-auto flex items-center justify-between gap-4">
        <div class="flex items-baseline gap-1.5">
          <span class="text-xs text-zinc-400">应付合计:</span>
          <span class="text-2xl font-extrabold text-[#ffd700]">${{ finalTotal.toFixed(2) }}</span>
          <span class="text-xs text-zinc-400 font-normal">({{ localPayCurrencySymbol }} {{ localPayAmountFormatted }})</span>
        </div>
        <button
          class="px-8 h-12 bg-gradient-to-r from-[#ffd700] to-[#ffaa00] text-[#0a0a0f] rounded-xl text-base font-extrabold cursor-pointer hover:shadow-[0_6px_20px_rgba(255,215,0,0.35)] hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          :disabled="submitting"
          @click="handleConfirmPay"
        >
          <span v-if="submitting" class="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
          <span v-else>确认支付</span>
        </button>
      </div>
    </div>

    <!-- Coupon Selection Modal -->
    <UModal v-model:open="showCouponModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-ticket" class="w-5 h-5 text-[#ffd700]" />
            选择优惠券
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
            <span class="text-xs font-semibold">不使用优惠券</span>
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
          暂无可用优惠券
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { DescriptorField, ElementOption, SkuInfo } from '~/generated/api/consumer_bff.pb'

definePageMeta({ layout: 'blank', middleware: 'auth' })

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

const items = ref<any[]>([])
const gameAccount = ref('')
const selectedServer = ref('亚服')
const isEditingAccount = ref(false)
const emailInput = ref('')
const remark = ref('')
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
const paymentMethods = ref<any[]>([])

// Preview Checkout Response
const previewResult = ref<any>(null)

const atomLabelMap: Record<string, string> = {
  ACCOUNT: '游戏充值账号',
  SERVER: '区服选择',
  REGION: '大区选择',
  EMAIL: '接收邮箱',
  ROLE_ID: '角色ID',
  CHARACTER_NAME: '角色名称',
  PLAYER_TAG: '玩家Tag',
}

function getFieldLabel(atomCode: string): string {
  return atomLabelMap[atomCode] || atomCode
}

function getFieldPlaceholder(atomCode: string): string {
  if (atomCode === 'ACCOUNT') return '请输入您的游戏账号 / QQ / 微信号'
  if (atomCode === 'EMAIL') return '请输入接收卡密 / 订单通知的邮箱'
  if (atomCode === 'SERVER') return '请选择游戏区服'
  if (atomCode === 'ROLE_ID') return '请输入角色ID'
  return `请输入${getFieldLabel(atomCode)}`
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
    list.push({ atomCode: 'EMAIL', label: '接收邮箱', required: true, control: 'TEXT' })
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
  PHP: '菲律宾比索', MYR: '马来西亚林吉特', THB: '泰铢', VND: '越南盾',
  SGD: '新加坡元', CNY: '人民币', HKD: '港币', TWD: '新台币',
  JPY: '日元', KRW: '韩元', USD: '美元', IDR: '印尼盾',
  GBP: '英镑', EUR: '欧元', AUD: '澳元', CAD: '加元',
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
      { label: '亚服 (Asia)', value: '亚服' },
      { label: '国服 (China)', value: '国服' },
      { label: '美服 (America)', value: '美服' },
      { label: '欧服 (Europe)', value: '欧服' },
      { label: '港澳台服 (HK/TW/MO)', value: '港澳台服' },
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
        desc: m.payCurrency ? `使用 ${m.payCurrency} 扣款` : '推荐支付方式',
        color: m.methodCode === 'alipay' ? '#1677FF' : m.methodCode === 'wechat' ? '#07C160' : m.methodCode === 'balance' ? '#F59E00' : '#00AAD2'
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

/** 3. 本单可用券列表 API (listOrderCoupons) */
async function fetchOrderCoupons() {
  if (items.value.length === 0) return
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
        name: c.title || c.name || '通用优惠券',
        value: Number(c.valueAmount || 0) / 100,
        condition: Number(c.thresholdAmount || 0) > 0
          ? `满 $${(Number(c.thresholdAmount) / 100).toFixed(2)} 可用`
          : '无门槛使用',
      }))
    } else {
      availableCoupons.value = []
    }
  } catch {
    availableCoupons.value = []
  }
}

/** 4. 结算预览 API (previewCheckout) */
async function triggerPreviewCheckout() {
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
          spec: targetSku?.specName || '标准规格',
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

  // 并行调用 4 大结算接口
  await Promise.all([
    fetchCheckoutCountries(),
    fetchPayMethods(),
    fetchOrderCoupons(),
    (async () => {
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

  // 执行第一次只读结算预览
  await triggerPreviewCheckout()

  loading.value = false
}

/** 5. 提交订单 API (createOrder) */
async function handleConfirmPay() {
  for (const field of activeFields.value) {
    if (field.required && !getFieldValue(field.atomCode)) {
      toast.add({ title: `请先填写 ${field.label}！`, color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
      return
    }
  }

  submitting.value = true
  try {
    const existingNo = (route.query.orderNo as string) || (route.query.orderId as string) || ''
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

    if (selectedPayment.value === 'balance') {
      try {
        await orderApi.payByBalance(orderNo, { orderNo, paymentPassword: '123456' })
        router.push(`/payment-result?orderNo=${orderNo}&status=success`)
      } catch (err: any) {
        toast.add({ title: '余额支付失败', description: err.message || '余额不足或支付密码错误', color: 'error', icon: 'i-heroicons-x-circle' })
      }
    } else {
      try {
        const payInit = await orderApi.initiatePayment(orderNo, {
          orderNo,
          methodCode: selectedPayment.value,
          countryCode: selectedCountry.value?.code || 'US',
          returnUrl: window.location.origin + '/payment-result?orderNo=' + orderNo + '&status=success',
        })

        // 跳过中间等待页，直接跳转三方收银台
        if (payInit && payInit.clientActionType === 'redirect' && payInit.clientActionPayload) {
          window.location.href = payInit.clientActionPayload
          return
        }

        const paymentNo = payInit?.paymentNo || ''
        router.push(`/payment-processing?orderNo=${orderNo}&paymentNo=${paymentNo}`)
      } catch (err: any) {
        toast.add({ title: '发起支付失败', description: err.message || '请稍后重试', color: 'error', icon: 'i-heroicons-x-circle' })
      }
    }
  } catch (err: any) {
    toast.add({ title: '提交订单失败', description: err.message || '请稍后重试', color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
</style>
