<template>
  <div class="balance-page min-h-screen bg-[#0a0a0f] text-white pb-16">
    <PageHeader :title="$t('balance.title')" back="/profile" />

    <!-- Loading Skeleton -->
    <div v-if="loading" class="max-w-4xl mx-auto px-4 py-6 animate-pulse space-y-6">
      <div class="h-32 bg-white/3 border border-white/6 rounded-2xl"></div>
      <div class="h-64 bg-white/3 border border-white/6 rounded-2xl"></div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="max-w-4xl mx-auto px-4 py-12 text-center">
      <div class="text-4xl mb-4">⚠️</div>
      <div class="text-zinc-400 text-sm mb-4">{{ error }}</div>
      <UButton color="primary" size="sm" class="bg-[#ffd700] text-black font-semibold hover:bg-[#e6a800]" @click="fetchData">
        {{ $t('balance.reload') }}
      </UButton>
    </div>

    <!-- Main Content -->
    <div v-else class="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <!-- 1. 余额概览卡片 -->
      <div class="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-[#ffd700]/15 via-[#ffc107]/8 to-[#ffd700]/5 border border-[#ffd700]/25 shadow-xl backdrop-blur-md">
        <!-- Decoration glow -->
        <div class="absolute -top-10 -right-10 w-40 h-40 bg-[#ffd700]/10 rounded-full blur-2xl pointer-events-none"></div>

        <div class="flex items-start justify-between relative z-10">
          <div class="space-y-1.5">
            <div class="text-xs text-zinc-300 font-medium flex items-center gap-1.5">
              <UIcon name="i-heroicons-shield-check" class="w-4 h-4 text-[#ffd700]" />
              {{ $t('balance.totalBalanceUsd') }}
            </div>
            <div class="text-3xl sm:text-4xl font-extrabold text-[#ffd700] tracking-tight font-mono">
              {{ formatUsdBalance(totalUsdBalance) }}
            </div>
            <div class="text-xs text-zinc-400">
              {{ $t('balance.fxRateNote') }}
            </div>
          </div>

          <button
            class="px-5 py-2.5 bg-gradient-to-r from-[#ffd700] to-[#e6a800] text-[#0a0a0f] font-extrabold text-sm rounded-xl hover:shadow-[0_4px_20px_rgba(255,215,0,0.35)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
            @click="openRechargeModal"
          >
            <UIcon name="i-heroicons-plus" class="w-4 h-4" />
            {{ $t('balance.recharge') }}
          </button>
        </div>
      </div>

      <!-- 2. 各币种余额列表 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4 backdrop-blur-md">
        <div class="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <div class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-currency-dollar" class="w-5 h-5 text-[#ffd700]" />
              {{ $t('balance.multiCurrencyBalances') }}
            </div>
            <div class="text-xs text-zinc-400 mt-1">{{ $t('balance.multiCurrencyDesc') }}</div>
          </div>
          <button
            class="text-xs font-semibold text-[#ffd700] hover:underline flex items-center gap-1 cursor-pointer bg-[#ffd700]/10 px-3 py-1.5 rounded-lg border border-[#ffd700]/20 hover:bg-[#ffd700]/20 transition-all"
            @click="openTxHistoryModal"
          >
            <UIcon name="i-heroicons-clock" class="w-4 h-4" />
            {{ $t('balance.txHistory') }}
          </button>
        </div>

        <div class="divide-y divide-white/5">
          <div
            v-for="item in currencyBalances"
            :key="item.code"
            class="flex items-center justify-between py-3.5 hover:bg-white/[0.02] px-2 rounded-xl transition-colors"
          >
            <div class="flex items-center gap-3.5">
              <span class="text-2xl shrink-0">{{ item.flag }}</span>
              <div>
                <div class="text-sm font-semibold text-white">{{ item.name }}</div>
                <div class="text-xs font-mono text-zinc-400">{{ item.code }}</div>
              </div>
            </div>
            <div class="text-right">
              <div class="text-sm font-semibold text-white font-mono">{{ item.symbol }}{{ formatNumber(item.amount) }}</div>
              <div class="text-xs text-[#ffd700] font-mono mt-0.5">
                {{ item.code === 'USD' ? '=' : '≈' }} ${{ formatNumber(item.usdEquivalent) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== 充值 5 步 Modal ==================== -->
    <UModal v-model:open="showRechargeModal" :ui="{ content: 'max-w-xl' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-plus-circle" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('balance.rechargeModalTitle') }}
          </h3>
          <button
            class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
            @click="showRechargeModal = false"
          >
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>

      <template #body>
        <div class="space-y-5">
          <!-- 充值步骤指示器 -->
          <div class="flex items-center justify-between px-1 pb-2">
            <div
              v-for="(stepItem, idx) in steps"
              :key="stepItem.step"
              class="flex items-center"
            >
              <div class="flex flex-col items-center gap-1">
                <div
                  class="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all"
                  :class="[
                    currentStep === stepItem.step
                      ? 'bg-[#ffd700] text-[#0a0a0f] shadow-[0_0_10px_rgba(255,215,0,0.4)]'
                      : currentStep > stepItem.step
                        ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                        : 'bg-white/10 text-zinc-500'
                  ]"
                >
                  <UIcon v-if="currentStep > stepItem.step" name="i-heroicons-check" class="w-4 h-4" />
                  <span v-else>{{ stepItem.step }}</span>
                </div>
                <span
                  class="text-[11px] whitespace-nowrap transition-colors"
                  :class="currentStep === stepItem.step ? 'text-[#ffd700] font-semibold' : 'text-zinc-400'"
                >
                  {{ stepItem.label }}
                </span>
              </div>
              <div
                v-if="idx < steps.length - 1"
                class="w-6 sm:w-10 h-0.5 mx-1 -mt-4 transition-colors"
                :class="currentStep > stepItem.step ? 'bg-green-500/40' : 'bg-white/10'"
              ></div>
            </div>
          </div>

          <!-- 步骤1：选择充值金额 -->
          <div v-if="currentStep === 1" class="space-y-4">
            <div class="text-sm font-bold text-white">{{ $t('balance.selectRechargeAmount') }}</div>

            <div class="grid grid-cols-3 gap-2.5">
              <button
                v-for="amt in selectedRegion.presets"
                :key="amt"
                class="py-3 px-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer font-mono"
                :class="[
                  selectedAmount === amt && !customAmountInput
                    ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700] shadow-[0_0_12px_rgba(255,215,0,0.15)]'
                    : 'bg-white/5 border-white/10 text-zinc-200 hover:border-[#ffd700]/40'
                ]"
                @click="selectPresetAmount(amt)"
              >
                {{ selectedRegion.symbol }}{{ formatNumber(amt) }}
              </button>
            </div>

            <!-- 自定义金额 -->
            <div class="space-y-1">
              <div class="relative flex items-center">
                <span class="absolute left-3.5 text-zinc-400 font-semibold text-sm">{{ selectedRegion.symbol }}</span>
                <input
                  v-model="customAmountInput"
                  type="number"
                  min="1"
                  max="50000"
                  :placeholder="$t('balance.customAmountPlaceholder')"
                  class="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#ffd700] transition-colors"
                  @input="handleCustomInput"
                />
              </div>
              <div class="text-[11px] text-zinc-400">
                {{ $t('balance.amountRangeTip') }}
              </div>
            </div>

            <!-- 充值金额汇总 -->
            <div class="bg-white/4 border border-white/6 rounded-xl p-4 space-y-2">
              <div class="flex justify-between text-xs text-zinc-300">
                <span>{{ $t('balance.rechargeAmount') }}</span>
                <span class="font-semibold text-white font-mono">{{ selectedRegion.symbol }}{{ formatNumber(finalAmount) }}</span>
              </div>
              <div class="flex justify-between text-sm font-bold border-t border-white/6 pt-2">
                <span class="text-zinc-200">{{ $t('balance.usdArrivalAmount') }}</span>
                <span class="text-[#ffd700] font-mono">${{ formatNumber(finalUsdAmount) }} USD</span>
              </div>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                class="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-zinc-300 font-semibold hover:bg-white/10 cursor-pointer text-sm"
                @click="showRechargeModal = false"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                class="flex-1 py-3 bg-gradient-to-r from-[#ffd700] to-[#e6a800] text-[#0a0a0f] font-bold rounded-xl hover:shadow-lg transition-all cursor-pointer text-sm"
                @click="goToStep(2)"
              >
                {{ $t('balance.nextStep') }}
              </button>
            </div>
          </div>

          <!-- 步骤2：选择国家/地区 -->
          <div v-else-if="currentStep === 2" class="space-y-4">
            <div class="text-sm font-bold text-white">{{ $t('balance.selectRegionTitle') }}</div>

            <!-- 充值金额展示 Bar -->
            <div class="flex justify-between items-center bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-xl px-4 py-3">
              <div>
                <div class="text-xs text-zinc-300">{{ $t('balance.currentSelectedDenomination') }}</div>
                <div class="text-xs text-[#ffd700] mt-0.5">{{ selectedRegion.currency }} · {{ selectedRegion.currencyName }}</div>
              </div>
              <div class="text-lg font-bold text-[#ffd700] font-mono">
                {{ selectedRegion.symbol }}{{ formatNumber(finalAmount) }}
              </div>
            </div>

            <!-- 地区搜索 -->
            <div class="relative">
              <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
              <input
                v-model="regionSearchKeyword"
                type="text"
                :placeholder="$t('balance.searchRegionPlaceholder')"
                class="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              />
            </div>

            <!-- 地区列表 -->
            <div class="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              <div
                v-for="reg in filteredRegions"
                :key="reg.code"
                class="flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer"
                :class="[
                  selectedRegion.code === reg.code
                    ? 'bg-[#ffd700]/15 border-[#ffd700] text-white'
                    : 'bg-white/[0.03] border-transparent hover:bg-white/6'
                ]"
                @click="selectRegion(reg)"
              >
                <div class="flex items-center gap-3">
                  <span class="text-2xl">{{ reg.flag }}</span>
                  <span class="text-sm font-medium">{{ reg.name }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-zinc-300">{{ reg.currency }}</span>
                  <UIcon v-if="selectedRegion.code === reg.code" name="i-heroicons-check-circle" class="w-5 h-5 text-[#ffd700]" />
                </div>
              </div>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                class="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-zinc-300 font-semibold hover:bg-white/10 cursor-pointer text-sm"
                @click="goToStep(1)"
              >
                {{ $t('balance.prevStep') }}
              </button>
              <button
                class="flex-1 py-3 bg-gradient-to-r from-[#ffd700] to-[#e6a800] text-[#0a0a0f] font-bold rounded-xl hover:shadow-lg transition-all cursor-pointer text-sm"
                @click="goToStep(3)"
              >
                {{ $t('balance.nextStep') }}
              </button>
            </div>
          </div>

          <!-- 步骤3：选择支付方式 -->
          <div v-else-if="currentStep === 3" class="space-y-4">
            <div class="text-sm font-bold text-white">{{ $t('balance.selectPaymentChannel') }}</div>

            <div class="flex justify-between items-center bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-xl px-4 py-3">
              <div>
                <div class="text-xs text-zinc-300">{{ $t('balance.regionAndCurrency') }}</div>
                <div class="text-xs text-[#ffd700] mt-0.5">{{ selectedRegion.flag }} {{ selectedRegion.name }} · {{ selectedRegion.currency }}</div>
              </div>
              <div class="text-lg font-bold text-[#ffd700] font-mono">
                {{ selectedRegion.symbol }}{{ formatNumber(finalAmount) }}
              </div>
            </div>

            <!-- 支付渠道列表 -->
            <div class="space-y-2.5">
              <div
                v-for="pm in currentPaymentMethods"
                :key="pm.id"
                class="flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer"
                :class="[
                  selectedPaymentMethod === pm.id
                    ? 'bg-[#ffd700]/15 border-[#ffd700]'
                    : 'bg-white/[0.03] border-white/8 hover:bg-white/6'
                ]"
                @click="selectedPaymentMethod = pm.id"
              >
                <div class="flex items-center gap-3">
                  <div
                    class="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                    :style="{ backgroundColor: pm.color }"
                  >
                    {{ pm.icon }}
                  </div>
                  <div>
                    <div class="text-sm font-bold text-white flex items-center gap-2">
                      {{ pm.name }}
                      <span v-if="pm.tag" class="text-[10px] px-1.5 py-0.5 rounded bg-[#ffd700]/20 text-[#ffd700] font-medium">
                        {{ pm.tag }}
                      </span>
                    </div>
                    <div class="text-xs text-zinc-400 mt-0.5">{{ pm.desc }}</div>
                  </div>
                </div>
                <UIcon
                  :name="selectedPaymentMethod === pm.id ? 'i-heroicons-check-circle' : 'i-heroicons-minus-circle'"
                  class="w-5 h-5"
                  :class="selectedPaymentMethod === pm.id ? 'text-[#ffd700]' : 'text-zinc-600'"
                />
              </div>
            </div>

            <!-- 充值协议勾选 -->
            <div class="flex items-start gap-2.5 text-xs text-zinc-400 pt-1">
              <UCheckbox v-model="agreeAgreement" color="primary" class="mt-0.5" />
              <span>{{ $t('balance.agreementPrefix') }} <a class="text-[#ffd700] hover:underline" href="#" @click.prevent>{{ $t('balance.rechargeAgreement') }}</a> {{ $t('balance.and') }} <a class="text-[#ffd700] hover:underline" href="#" @click.prevent>{{ $t('balance.userTerms') }}</a></span>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                class="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-zinc-300 font-semibold hover:bg-white/10 cursor-pointer text-sm"
                @click="goToStep(2)"
              >
                {{ $t('balance.prevStep') }}
              </button>
              <button
                class="flex-1 py-3 bg-gradient-to-r from-[#ffd700] to-[#e6a800] text-[#0a0a0f] font-bold rounded-xl hover:shadow-lg transition-all cursor-pointer text-sm flex items-center justify-center gap-1.5"
                @click="goToStep(4)"
              >
                <UIcon name="i-heroicons-lock-closed" class="w-4 h-4" />
                {{ $t('balance.confirmPay') }}
              </button>
            </div>
          </div>

          <!-- 步骤4：支付安全验证 -->
          <div v-else-if="currentStep === 4" class="space-y-4">
            <div class="text-sm font-bold text-white">{{ $t('balance.securityVerifyTitle') }}</div>

            <div class="flex gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
              <button
                class="flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                :class="verifyType === 'sms' ? 'bg-[#ffd700]/20 text-[#ffd700] border border-[#ffd700]/40' : 'text-zinc-400 hover:text-white'"
                @click="verifyType = 'sms'"
              >
                {{ $t('balance.smsVerify') }}
              </button>
              <button
                class="flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                :class="verifyType === 'password' ? 'bg-[#ffd700]/20 text-[#ffd700] border border-[#ffd700]/40' : 'text-zinc-400 hover:text-white'"
                @click="verifyType = 'password'"
              >
                {{ $t('balance.pwdVerify') }}
              </button>
            </div>

            <!-- 短信验证 -->
            <div v-if="verifyType === 'sms'" class="space-y-3">
              <div class="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-blue-300 flex items-center gap-2">
                <UIcon name="i-heroicons-information-circle" class="w-4 h-4 shrink-0 text-blue-400" />
                {{ $t('balance.smsSentTip') }}
              </div>

              <div class="flex gap-2">
                <input
                  v-model="smsCode"
                  type="text"
                  maxlength="6"
                  :placeholder="$t('balance.smsCodePlaceholder')"
                  class="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-mono text-center tracking-widest focus:outline-none focus:border-[#ffd700]"
                />
                <button
                  class="px-4 py-2.5 bg-[#ffd700]/15 border border-[#ffd700]/40 text-[#ffd700] font-semibold text-xs rounded-xl hover:bg-[#ffd700]/25 transition-all cursor-pointer disabled:opacity-50"
                  :disabled="smsCountdown > 0"
                  @click="sendSms"
                >
                  {{ smsCountdown > 0 ? `${smsCountdown}s` : $t('balance.resend') }}
                </button>
              </div>
            </div>

            <!-- 支付密码 -->
            <div v-else class="space-y-3">
              <div class="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-blue-300 flex items-center gap-2">
                <UIcon name="i-heroicons-key" class="w-4 h-4 shrink-0 text-blue-400" />
                {{ $t('balance.pwdTip') }}
              </div>

              <div class="flex justify-center gap-2 py-2">
                <div
                  v-for="i in 6"
                  :key="i"
                  class="w-10 h-12 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center"
                >
                  <div v-if="payPassword.length >= i" class="w-3 h-3 rounded-full bg-[#ffd700]"></div>
                </div>
              </div>

              <input
                v-model="payPassword"
                type="password"
                maxlength="6"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center text-sm text-white tracking-widest focus:outline-none focus:border-[#ffd700]"
                :placeholder="$t('balance.clickToInputPwd')"
              />
            </div>

            <div class="flex gap-3 pt-2">
              <button
                class="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-zinc-300 font-semibold hover:bg-white/10 cursor-pointer text-sm"
                @click="goToStep(3)"
              >
                {{ $t('balance.prevStep') }}
              </button>
              <button
                class="flex-1 py-3 bg-gradient-to-r from-[#ffd700] to-[#e6a800] text-[#0a0a0f] font-bold rounded-xl hover:shadow-lg transition-all cursor-pointer text-sm flex items-center justify-center gap-1.5"
                :disabled="submitting"
                @click="submitRecharge"
              >
                <UIcon v-if="submitting" name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
                <span v-else>{{ $t('balance.submitRechargeBtn') }}</span>
              </button>
            </div>
          </div>

          <!-- 步骤5：完成 -->
          <div v-else-if="currentStep === 5" class="space-y-4 text-center py-2">
            <div class="w-16 h-16 rounded-full bg-green-500/20 text-green-400 border border-green-500/40 flex items-center justify-center mx-auto text-3xl">
              ✓
            </div>
            <div class="text-xl font-bold text-white">{{ $t('balance.rechargeSuccess') }}</div>
            <div class="text-2xl font-extrabold text-[#ffd700] font-mono">
              + {{ selectedRegion.symbol }}{{ formatNumber(finalAmount) }}
            </div>

            <div class="bg-white/3 border border-white/6 rounded-xl p-4 text-left space-y-2 text-xs text-zinc-300">
              <div class="flex justify-between">
                <span class="text-zinc-400">{{ $t('balance.rechargeNo') }}</span>
                <span class="font-mono text-white">{{ rechargeResult.orderNo }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-zinc-400">{{ $t('balance.billingRegionCurrency') }}</span>
                <span class="text-white">{{ rechargeResult.region }} ({{ rechargeResult.currency }})</span>
              </div>
              <div class="flex justify-between">
                <span class="text-zinc-400">{{ $t('balance.payMethod') }}</span>
                <span class="text-white">{{ rechargeResult.payMethodName }}</span>
              </div>
              <div class="flex justify-between border-t border-white/6 pt-2">
                <span class="text-zinc-400">{{ $t('balance.creditedUsd') }}</span>
                <span class="text-[#ffd700] font-bold font-mono">+ ${{ formatNumber(finalUsdAmount) }} USD</span>
              </div>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                class="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-zinc-300 font-semibold hover:bg-white/10 cursor-pointer text-sm"
                @click="showRechargeModal = false"
              >
                {{ $t('balance.doneAndClose') }}
              </button>
              <button
                class="flex-1 py-3 bg-gradient-to-r from-[#ffd700] to-[#e6a800] text-[#0a0a0f] font-bold rounded-xl hover:shadow-lg transition-all cursor-pointer text-sm"
                @click="showRechargeModal = false; openTxHistoryModal()"
              >
                {{ $t('balance.viewTxHistory') }}
              </button>
            </div>
          </div>
        </div>
      </template>
    </UModal>

    <!-- ==================== 交易记录 Modal ==================== -->
    <UModal v-model:open="showTxHistoryModal" :ui="{ content: 'max-w-xl' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-clock" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('balance.txHistory') }}
          </h3>
          <button
            class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
            @click="showTxHistoryModal = false"
          >
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>

      <template #body>
        <div class="space-y-4">
          <div class="flex gap-2">
            <button
              v-for="filter in ['all', 'recharge', 'expense']"
              :key="filter"
              class="px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer"
              :class="txFilter === filter ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700]' : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'"
              @click="switchTxFilter(filter)"
            >
              {{ filter === 'all' ? $t('balance.allDetails') : filter === 'recharge' ? $t('balance.rechargeRecords') : $t('balance.expenseDetails') }}
            </button>
          </div>

          <div class="max-h-80 overflow-y-auto pr-1">
            <div v-if="txLoading" class="text-center py-8 text-xs text-zinc-400">{{ $t('common.loading') }}</div>
            <table v-else-if="txList.length > 0" class="w-full text-xs text-left">
              <thead class="text-zinc-400 border-b border-white/10">
                <tr>
                  <th class="py-2">{{ $t('balance.txTime') }}</th>
                  <th class="py-2">{{ $t('balance.txType') }}</th>
                  <th class="py-2">{{ $t('balance.txAmount') }}</th>
                  <th class="py-2 text-right">{{ $t('balance.txStatus') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                <tr v-for="(tx, idx) in txList" :key="idx" class="text-zinc-300">
                  <td class="py-2.5">{{ tx.time }}</td>
                  <td class="py-2.5 font-medium text-white">{{ tx.title }}</td>
                  <td class="py-2.5 font-bold" :class="tx.amount.startsWith('+') ? 'text-green-400' : 'text-zinc-200'">{{ tx.amount }}</td>
                  <td class="py-2.5 text-right font-semibold" :class="(tx.status === '处理中' || tx.status === 'PROCESSING' || tx.status === 'processing') ? 'text-amber-400' : 'text-green-400'">{{ tx.status || $t('balance.txCompleted') }}</td>
                </tr>
              </tbody>
            </table>
            <div v-else class="text-center py-8 text-xs text-zinc-400">{{ $t('balance.noTxRecords') }}</div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const balanceApi = useBalanceApi()
const globalApi = useGlobalApi()
const orderApi = useOrderApi()
const regionLangStore = useRegionLangStore()
const toast = useToast()

const loading = ref(true)
const error = ref('')

const totalUsdBalance = ref<number>(55454.00)
const showRechargeModal = ref(false)
const currentStep = ref(1)

const steps = computed(() => [
  { step: 1, label: t('balance.step1') },
  { step: 2, label: t('balance.step2') },
  { step: 3, label: t('balance.step3') },
  { step: 4, label: t('balance.step4') },
  { step: 5, label: t('balance.step5') },
])

// Multi-currency balances
const currencyBalances = ref([
  { flag: '🇺🇸', name: 'USD', code: 'USD', symbol: '$', amount: 12500.00, usdRate: 1, usdEquivalent: 12500.00 },
  { flag: '🇨🇳', name: 'CNY', code: 'CNY', symbol: '¥', amount: 50000.00, usdRate: 0.1389, usdEquivalent: 6945.00 },
  { flag: '🇪🇺', name: 'EUR', code: 'EUR', symbol: '€', amount: 8200.00, usdRate: 1.08, usdEquivalent: 8856.00 },
  { flag: '🇯🇵', name: 'JPY', code: 'JPY', symbol: '¥', amount: 380000, usdRate: 0.0065, usdEquivalent: 2470.00 },
  { flag: '🇬🇧', name: 'GBP', code: 'GBP', symbol: '£', amount: 5800.00, usdRate: 1.27, usdEquivalent: 7366.00 },
  { flag: '🇸🇬', name: 'SGD', code: 'SGD', symbol: 'S$', amount: 3200.00, usdRate: 0.74, usdEquivalent: 2368.00 },
  { flag: '🇦🇺', name: 'AUD', code: 'AUD', symbol: 'A$', amount: 4500.00, usdRate: 0.66, usdEquivalent: 2970.00 },
  { flag: '🇨🇦', name: 'CAD', code: 'CAD', symbol: 'C$', amount: 4800.00, usdRate: 0.74, usdEquivalent: 3552.00 },
])

// Region options (API driven with fallback)
const regionOptions = ref([
  { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', currencyName: 'USD', symbol: '$', rate: 1, presets: [10, 20, 50, 100, 200, 500] },
  { code: 'CN', name: 'China', flag: '🇨🇳', currency: 'CNY', currencyName: 'CNY', symbol: '¥', rate: 0.1389, presets: [100, 200, 500, 1000, 2000, 5000] },
  { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', currency: 'HKD', currencyName: 'HKD', symbol: 'HK$', rate: 0.128, presets: [200, 500, 1000, 2000, 5000, 10000] },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD', currencyName: 'SGD', symbol: 'S$', rate: 0.74, presets: [50, 100, 200, 500, 1000, 2000] },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', currency: 'JPY', currencyName: 'JPY', symbol: '¥', rate: 0.0065, presets: [5000, 10000, 20000, 50000, 100000, 200000] },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', currencyName: 'GBP', symbol: '£', rate: 1.27, presets: [25, 50, 100, 250, 500, 1000] },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR', currencyName: 'EUR', symbol: '€', rate: 1.08, presets: [50, 100, 200, 500, 1000, 2000] },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD', currencyName: 'AUD', symbol: 'A$', rate: 0.66, presets: [50, 100, 200, 500, 1000, 2000] },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', currencyName: 'CAD', symbol: 'C$', rate: 0.74, presets: [50, 100, 200, 500, 1000, 2000] },
])

const selectedRegion = ref(regionOptions.value[0]!)
const selectedAmount = ref<number>(100)
const customAmountInput = ref('')
const regionSearchKeyword = ref('')

const filteredRegions = computed(() => {
  if (!regionSearchKeyword.value.trim()) return regionOptions.value
  const kw = regionSearchKeyword.value.toLowerCase().trim()
  return regionOptions.value.filter(r =>
    r.name.toLowerCase().includes(kw) ||
    r.code.toLowerCase().includes(kw) ||
    r.currency.toLowerCase().includes(kw)
  )
})

// Dynamic Payment Methods list from API
const dynamicPayMethods = ref<Array<{ id: string; name: string; desc: string; tag?: string; icon: string; color: string }>>([])
const payMethodLoading = ref(false)

const payMethodPresetMap: Record<string, { name: string; desc: string; tag?: string; icon: string; color: string }> = {
  paypal: { name: 'PayPal', desc: 'PayPal', icon: 'P', color: '#003087' },
  alipay: { name: 'Alipay', desc: 'Alipay', icon: '支', color: '#1677FF' },
  wechat: { name: 'WeChat Pay', desc: 'WeChat Pay', icon: '微', color: '#07C160' },
  card: { name: 'Credit / Debit Card', desc: 'Visa / MasterCard / Amex', icon: '💳', color: '#6366F1' },
  stripe: { name: 'Stripe', desc: 'Stripe Pay', icon: '💳', color: '#635BFF' },
  applepay: { name: 'Apple Pay', desc: 'Apple Pay', icon: '', color: '#000000' },
  googlepay: { name: 'Google Pay', desc: 'Google Pay', icon: 'G', color: '#4285F4' },
}

const currentPaymentMethods = computed(() => {
  if (dynamicPayMethods.value.length > 0) return dynamicPayMethods.value
  return [
    { id: 'paypal', name: 'PayPal', desc: 'PayPal', icon: 'P', color: '#003087' },
    { id: 'alipay', name: 'Alipay', desc: 'Alipay', icon: '支', color: '#1677FF' },
    { id: 'card', name: 'Credit / Debit Card', desc: 'Visa / MasterCard / Amex', icon: '💳', color: '#6366F1' },
  ]
})

const selectedPaymentMethod = ref('paypal')
const agreeAgreement = ref(true)

// Verification step
const verifyType = ref<'sms' | 'password'>('sms')
const smsCode = ref('')
const smsCountdown = ref(0)
let smsTimer: any = null
const payPassword = ref('')
const submitting = ref(false)

// Result
const rechargeResult = reactive({
  orderNo: '',
  region: '',
  currency: '',
  payMethodName: '',
  time: '',
})

// Transaction History Modal
const showTxHistoryModal = ref(false)
const txFilter = ref('all')
const txLoading = ref(false)
const txList = ref<any[]>([])

// Calculations
const finalAmount = computed(() => {
  if (customAmountInput.value) {
    const val = parseFloat(customAmountInput.value)
    return isNaN(val) || val <= 0 ? 0 : val
  }
  return selectedAmount.value
})

const finalUsdAmount = computed(() => {
  return finalAmount.value * selectedRegion.value.rate
})

// Formatters
function formatNumber(val: number) {
  return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatUsdBalance(val: number) {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`
}

function selectPresetAmount(amt: number) {
  selectedAmount.value = amt
  customAmountInput.value = ''
}

function handleCustomInput() {
  if (customAmountInput.value) {
    selectedAmount.value = 0
  }
}

async function fetchPayMethodsForCountry(countryCode: string) {
  payMethodLoading.value = true
  try {
    const res = await orderApi.listPayMethods(countryCode)
    if (res && res.items && res.items.length > 0) {
      dynamicPayMethods.value = res.items.map(item => {
        const code = item.methodCode.toLowerCase()
        const meta = payMethodPresetMap[code] || { name: item.methodCode.toUpperCase(), desc: 'Online Payment', icon: '💳', color: '#6366F1' }
        return {
          id: item.methodCode,
          name: meta.name,
          desc: meta.desc,
          tag: meta.tag,
          icon: item.icon?.url ? '' : meta.icon,
          color: meta.color
        }
      })
      if (dynamicPayMethods.value.length > 0) {
        selectedPaymentMethod.value = dynamicPayMethods.value[0]!.id
      }
    }
  } catch {
    // Keep current fallback
  } finally {
    payMethodLoading.value = false
  }
}

function selectRegion(reg: typeof regionOptions.value[0]) {
  selectedRegion.value = reg
  selectedAmount.value = reg.presets[1] || 100
  customAmountInput.value = ''
  fetchPayMethodsForCountry(reg.code)
}

function openRechargeModal() {
  currentStep.value = 1
  showRechargeModal.value = true
  fetchPayMethodsForCountry(selectedRegion.value.code)
}

function goToStep(step: number) {
  if (step === 2 && finalAmount.value <= 0) {
    toast.add({ title: t('balance.inputValidAmountToast'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  if (step === 4 && !agreeAgreement.value) {
    toast.add({ title: t('balance.agreeAgreementToast'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  if (step === 4 && verifyType.value === 'sms' && smsCountdown.value === 0) {
    sendSms()
  }
  currentStep.value = step
}

function sendSms() {
  if (smsCountdown.value > 0) return
  smsCountdown.value = 60
  if (smsTimer) clearInterval(smsTimer)
  smsTimer = setInterval(() => {
    smsCountdown.value--
    if (smsCountdown.value <= 0) {
      clearInterval(smsTimer)
      smsTimer = null
    }
  }, 1000)
}

async function submitRecharge() {
  if (verifyType.value === 'sms') {
    if (!smsCode.value || smsCode.value.length !== 6) {
      toast.add({ title: t('balance.input6DigitSmsToast'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
      return
    }
  } else {
    if (!payPassword.value || payPassword.value.length !== 6) {
      toast.add({ title: t('balance.input6DigitPwdToast'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
      return
    }
  }

  submitting.value = true

  try {
    const usdCents = Math.round(finalUsdAmount.value * 100).toString()

    const res = await balanceApi.createRecharge({
      usdAmount: usdCents,
      countryCode: selectedRegion.value.code,
      methodCode: selectedPaymentMethod.value,
      returnUrl: window.location.href,
    })

    if (res) {
      // Third-party cashier redirect (Stripe / PayPal / Cashier URL)
      if (res.clientActionType === 'redirect' && res.clientActionPayload) {
        window.location.href = res.clientActionPayload
        return
      }

      const now = new Date()
      const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`

      rechargeResult.orderNo = res.rechargeNo || `RC${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${Math.floor(10000 + Math.random() * 90000)}`
      rechargeResult.region = selectedRegion.value.name
      rechargeResult.currency = res.payCurrency || selectedRegion.value.currency
      const pmObj = currentPaymentMethods.value.find(p => p.id === selectedPaymentMethod.value)
      rechargeResult.payMethodName = pmObj?.name || selectedPaymentMethod.value
      rechargeResult.time = timeStr

      // Refresh balance from API
      fetchData()
      currentStep.value = 5
    }
  } catch (err: any) {
    toast.add({ title: t('balance.rechargeFailedToast'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    submitting.value = false
  }
}

async function openTxHistoryModal() {
  showTxHistoryModal.value = true
  fetchTxList()
}

async function switchTxFilter(filter: string) {
  txFilter.value = filter
  fetchTxList()
}

async function fetchTxList() {
  txLoading.value = true
  try {
    if (txFilter.value === 'recharge') {
      const res = await balanceApi.listRechargeOrders({ page: 1, pageSize: 50 })
      if (res && res.items) {
        txList.value = res.items.map((tItem: any) => ({
          time: (tItem.createdAt || '').replace('T', ' ').slice(0, 16),
          title: `RC (${tItem.rechargeNo || ''})`,
          amount: `+$${(Number(tItem.creditedAmount || tItem.payAmount || 0) / 100).toFixed(2)}`,
          status: tItem.status === 'completed' || tItem.status === 'paid' ? t('balance.txCompleted') : t('balance.txProcessing'),
          type: 'recharge'
        }))
      } else {
        txList.value = []
      }
    } else {
      const res = await balanceApi.listWalletTransactions({ tab: txFilter.value as any })
      if (res && res.items) {
        txList.value = res.items.map((tItem: any) => ({
          time: (tItem.createdAt || '').replace('T', ' ').slice(0, 16),
          title: tItem.summary || tItem.bizType || t('balance.allDetails'),
          amount: `${tItem.direction === 'in' ? '+' : '-'}$${(Number(tItem.amount || 0) / 100).toFixed(2)}`,
          status: t('balance.txCompleted'),
          type: tItem.direction === 'in' ? 'recharge' : 'expense'
        }))
      } else {
        txList.value = []
      }
    }
  } catch {
    txList.value = []
  } finally {
    txLoading.value = false
  }
}

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const bal = await balanceApi.getBalance()
    if (bal && (bal as any).balanceAmount !== undefined) {
      totalUsdBalance.value = Number((bal as any).balanceAmount) / 100
      const usdItem = currencyBalances.value.find(c => c.code === 'USD')
      if (usdItem) {
        usdItem.amount = totalUsdBalance.value
        usdItem.usdEquivalent = totalUsdBalance.value
      }
    }
  } catch {
    // Fallback
  }

  // Load dynamic recharge presets
  try {
    const opts = await balanceApi.getRechargeOptions()
    if (opts && opts.presets && opts.presets.length > 0) {
      const presetsInUsd = opts.presets.map(p => Number(p) / 100)
      regionOptions.value.forEach(r => {
        r.presets = presetsInUsd
      })
    }
  } catch {}

  // Load dynamic regions list
  try {
    const regRes = await globalApi.listRegions()
    if (regRes && regRes.items && regRes.items.length > 0) {
      const mapped = regRes.items.map(r => {
        const existing = regionOptions.value.find(ex => ex.code === r.code)
        return {
          code: r.code,
          name: r.name,
          flag: existing?.flag || '🌐',
          currency: r.currency || 'USD',
          currencyName: r.currency || 'USD',
          symbol: existing?.symbol || '$',
          rate: existing?.rate || 1,
          presets: existing?.presets || [10, 20, 50, 100, 200, 500]
        }
      })
      regionOptions.value = mapped
      if (!selectedRegion.value || !mapped.find(m => m.code === selectedRegion.value.code)) {
        selectedRegion.value = mapped[0]!
      }
    }
  } catch {}

  // Load real-time FX rates from API
  try {
    const fxRes = await globalApi.getFxRates()
    if (fxRes && fxRes.items && fxRes.items.length > 0) {
      currencyBalances.value.forEach(curItem => {
        if (curItem.code === 'USD') {
          curItem.usdRate = 1
          curItem.usdEquivalent = curItem.amount
          return
        }

        const directFx = fxRes.items.find(f => f.fromCurrency === curItem.code && f.toCurrency === 'USD')
        if (directFx) {
          const rate = Number(directFx.rateE8 || 0) / 1e8
          if (rate > 0) {
            curItem.usdRate = rate
            curItem.usdEquivalent = curItem.amount * rate
            const regItem = regionOptions.value.find(r => r.currency === curItem.code)
            if (regItem) regItem.rate = rate
          }
          return
        }

        const inverseFx = fxRes.items.find(f => f.fromCurrency === 'USD' && f.toCurrency === curItem.code)
        if (inverseFx) {
          const rateToCur = Number(inverseFx.rateE8 || 0) / 1e8
          if (rateToCur > 0) {
            const usdRate = 1 / rateToCur
            curItem.usdRate = usdRate
            curItem.usdEquivalent = curItem.amount * usdRate
            const regItem = regionOptions.value.find(r => r.currency === curItem.code)
            if (regItem) regItem.rate = usdRate
          }
        }
      })
    }
  } catch {}

  loading.value = false
}

onMounted(() => {
  if (regionLangStore.region) {
    const match = regionOptions.value.find(r => r.code === regionLangStore.region)
    if (match) selectedRegion.value = match
  }
  fetchData()
})
</script>
