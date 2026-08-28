<template>
  <div class="profile-page min-h-screen bg-[#0a0a0f] text-white pb-16">
    <PageHeader :title="$t('profile.title')" back="/" />

    <!-- Loading skeleton -->
    <div v-if="loading" class="max-w-4xl mx-auto px-4 py-6 animate-pulse space-y-6">
      <div class="h-24 bg-white/3 border border-white/6 rounded-2xl"></div>
      <div class="h-36 bg-white/3 border border-white/6 rounded-2xl"></div>
      <div class="h-48 bg-white/3 border border-white/6 rounded-2xl"></div>
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="max-w-4xl mx-auto px-4 py-12 text-center">
      <div class="text-4xl mb-4">⚠️</div>
      <div class="text-zinc-400 text-sm mb-4">{{ error }}</div>
      <UButton color="primary" size="sm" class="bg-[#ffd700] text-black font-semibold hover:bg-[#e6a800]" @click="fetchData">
        {{ $t('profile.reload') }}
      </UButton>
    </div>

    <!-- Main Content -->
    <div v-else class="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <!-- 1. Header User Info Row -->
      <div class="flex items-center justify-between bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 backdrop-blur-md">
        <div class="flex items-center gap-4">
          <!-- Avatar -->
          <div class="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ffaa00] flex items-center justify-center text-2xl font-extrabold text-[#0a0a0f] shrink-0 border-2 border-white/10 shadow-lg">
            {{ profile?.avatarInitial || profile?.nickname?.charAt(0) || authStore.user?.nickname?.charAt(0) || '?' }}
          </div>

          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="text-xl font-bold tracking-tight text-white">{{ profile?.nickname || authStore.user?.nickname || ('profile.user') }}</span>
              <!-- VIP Level Badge -->
              <span class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border bg-gradient-to-r from-[#ffd700]/15 to-[#ffaa00]/10 border-[#ffd700]/30 text-[#ffd700]">
                <UIcon name="i-heroicons-sparkles" class="w-3 h-3" />
                {{ profile?.memberLevel || 'VIP 1' }}
              </span>
            </div>

            <div class="text-xs text-zinc-400 flex items-center gap-3">
              <span v-if="(authStore.user as any)?.email || (profile as any)?.email">{{ (authStore.user as any)?.email || (profile as any)?.email }}</span>
              <span v-if="(authStore.user as any)?.phone || (profile as any)?.phone">{{ (authStore.user as any)?.phone || (profile as any)?.phone }}</span>
            </div>
          </div>
        </div>

        <!-- Settings Gear Button -->
        <button
          class="w-10 h-10 rounded-full bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-[#ffd700] hover:bg-[#ffd700]/10 hover:border-[#ffd700]/30 transition-all cursor-pointer"
          :title="$t('profile.systemSettings')"
          @click="showSettingsModal = true"
        >
          <UIcon name="i-heroicons-cog-6-tooth" class="w-5 h-5" />
        </button>
      </div>

      <!-- 2. Order Stats Section -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 backdrop-blur-md">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-clipboard-document-list" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('profile.myOrders') }}
          </h2>
          <NuxtLink to="/orders?tab=all" class="text-xs text-zinc-400 hover:text-[#ffd700] flex items-center gap-0.5 transition-colors">
            {{ $t('profile.allOrders') }}
            <UIcon name="i-heroicons-chevron-right" class="w-3.5 h-3.5" />
          </NuxtLink>
        </div>

        <div class="grid grid-cols-4 gap-3">
          <button
            class="stat-card group"
            @click="navigateTo('/orders?tab=all')"
          >
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ totalOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">{{ $t('profile.statAll') }}</span>
          </button>

          <button
            class="stat-card group"
            @click="navigateTo('/orders?tab=pending_payment')"
          >
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ pendingOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">{{ $t('profile.statPending') }}</span>
          </button>

          <button
            class="stat-card group relative"
            @click="navigateTo('/orders?tab=paid')"
          >
            <!-- Pulsing red dot if active -->
            <span v-if="processingOrdersCount > 0" class="absolute top-2 right-4 w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
            <span v-if="processingOrdersCount > 0" class="absolute top-2 right-4 w-2 h-2 rounded-full bg-red-500"></span>
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ processingOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">{{ $t('profile.statProcessing') }}</span>
          </button>

          <button
            class="stat-card group"
            @click="navigateTo('/orders?tab=completed')"
          >
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ completedOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">{{ $t('profile.statCompleted') }}</span>
          </button>
        </div>
      </div>

      <!-- 3. Categorized Menu Navigation -->
      <!-- Section 1: 交易与服务 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-5 pt-4 pb-2">
          {{ $t('profile.groupTrading') }}
        </div>
        <div class="divide-y divide-white/[0.05]">
          <!-- 我的余额 -->
          <NuxtLink to="/balance" class="menu-item group">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-wallet" class="w-5 h-5 text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.myBalance') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.approx') }} {{ displayBalance }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </NuxtLink>

          <!-- 我的优惠券 -->
          <NuxtLink to="/coupons" class="menu-item group">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-ticket" class="w-5 h-5 text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.myCoupons') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.couponsAvailable', { count: availableCouponsCount }) }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </NuxtLink>

          <!-- 交易记录 -->
          <div class="menu-item group" @click="openTxHistoryModal">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-clock" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.txHistory') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.txHistorySub') }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      <!-- Section 2: 个人中心 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-5 pt-4 pb-2">
          {{ $t('profile.groupPersonal') }}
        </div>
        <div class="divide-y divide-white/[0.05]">
          <!-- 使用管理 -->
          <div class="menu-item group" @click="showRedeemModal = true">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-gift" class="w-5 h-5 text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.redeemManagement') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.redeemManagementSub') }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          <!-- 收货管理 -->
          <div class="menu-item group" @click="openReceivingModal">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-envelope" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.receivingManagement') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.receivingManagementSub') }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          <!-- 我的收藏 -->
          <div class="menu-item group" @click="openFavoritesModal">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-heart" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.myFavorites') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.favoritesCount', { count: favoritesList.length }) }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      <!-- Section 3: 账户与帮助 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-5 pt-4 pb-2">
          {{ $t('profile.groupAccount') }}
        </div>
        <div class="divide-y divide-white/[0.05]">
          <!-- 账号安全 -->
          <div class="menu-item group" @click="showSecurityModal = true">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-shield-check" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.accountSecurity') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.accountSecuritySub') }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          <!-- 帮助中心 -->
          <NuxtLink to="/customer-service" class="menu-item group">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-question-mark-circle" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">{{ $t('profile.helpCenter') }}</div>
              <div class="text-xs text-zinc-400">{{ $t('profile.helpCenterSub') }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </NuxtLink>
        </div>
      </div>

      <!-- 4. Logout Button -->
      <button
        class="w-full py-3.5 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-400 font-semibold text-sm hover:bg-red-500/10 hover:border-red-500/40 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
        @click="showLogoutConfirm = true"
      >
        <UIcon name="i-heroicons-arrow-right-on-rectangle" class="w-5 h-5" />
        {{ $t('profile.logout') }}
      </button>
    </div>

    <!-- ==================== MODALS ==================== -->
    <!-- 1. 使用管理 Modal -->
    <UModal v-model:open="showRedeemModal" :ui="{ content: 'max-w-lg' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold flex items-center gap-2 text-[#ffd700]">
            <UIcon name="i-heroicons-gift" class="w-5 h-5" />
            {{ $t('profile.redeemModalTitle') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showRedeemModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-4">
          <!-- 兑换码输入框 -->
          <div class="space-y-2">
            <div class="flex gap-2">
              <input
                v-model="redeemCode"
                type="text"
                :placeholder="$t('profile.redeemPlaceholder')"
                class="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              />
              <button
                class="px-5 py-2.5 bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-sm rounded-xl hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                @click="submitRedeemCode"
              >
                {{ $t('profile.redeemBtn') }}
              </button>
            </div>
            <div class="text-xs text-zinc-400 flex items-center gap-1">
              <UIcon name="i-heroicons-information-circle" class="w-4 h-4 text-[#ffd700]" />
              {{ $t('profile.redeemDesc') }}
            </div>
          </div>

          <!-- Tabs: 可使用 vs 使用记录 -->
          <div class="flex gap-2 border-b border-white/10 pb-2">
            <button
              class="px-4 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer"
              :class="redeemTab === 'available' ? 'bg-[#ffd700]/15 text-[#ffd700]' : 'text-zinc-400 hover:text-white'"
              @click="redeemTab = 'available'"
            >
              {{ $t('profile.redeemAvailableTab', { count: redeemAvailableList.length }) }}
            </button>
            <button
              class="px-4 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer"
              :class="redeemTab === 'history' ? 'bg-[#ffd700]/15 text-[#ffd700]' : 'text-zinc-400 hover:text-white'"
              @click="redeemTab = 'history'"
            >
              {{ $t('profile.redeemHistoryTab') }}
            </button>
          </div>

          <!-- Tab Content -->
          <div v-if="redeemTab === 'available'" class="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div v-for="item in redeemAvailableList" :key="item.id" class="flex items-center justify-between p-3.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-[#ffd700]/10 flex items-center justify-center text-xl text-[#ffd700]">
                  {{ item.icon }}
                </div>
                <div>
                  <div class="text-sm font-bold text-white flex items-center gap-2">
                    {{ item.name }}
                    <span
                      class="text-[10px] px-2 py-0.5 rounded font-medium"
                      :class="item.type === 'direct' ? 'bg-green-500/15 text-green-400' : 'bg-[#ffd700]/15 text-[#ffd700]'"
                    >
                      {{ item.type === 'direct' ? $t('profile.typeDirect') : $t('profile.typeCard') }}
                    </span>
                  </div>
                  <div class="text-xs text-zinc-400 mt-0.5">{{ item.desc }}</div>
                </div>
              </div>
              <button
                class="px-3.5 py-1.5 bg-[#ffd700] text-[#0a0a0f] font-bold text-xs rounded-lg hover:bg-[#e6a800] transition-colors cursor-pointer"
                @click="openDirectRecharge(item)"
              >
                {{ $t('profile.useNow') }}
              </button>
            </div>
          </div>

          <div v-else class="max-h-72 overflow-y-auto pr-1">
            <table class="w-full text-xs text-left">
              <thead class="text-zinc-400 border-b border-white/10">
                <tr>
                  <th class="py-2">{{ $t('profile.redeemTime') }}</th>
                  <th class="py-2">{{ $t('profile.redeemProduct') }}</th>
                  <th class="py-2">{{ $t('profile.redeemType') }}</th>
                  <th class="py-2 text-right">{{ $t('profile.redeemStatus') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                <tr v-for="(h, idx) in redeemHistoryList" :key="idx" class="text-zinc-300">
                  <td class="py-2.5">{{ h.time }}</td>
                  <td class="py-2.5 font-medium text-white">{{ h.name }}</td>
                  <td class="py-2.5">
                    <span :class="h.type === 'direct' ? 'text-green-400' : 'text-[#ffd700]'">{{ h.type === 'direct' ? $t('profile.typeDirect') : $t('profile.typeCard') }}</span>
                  </td>
                  <td class="py-2.5 text-right font-semibold" :class="h.status === 'used' ? 'text-green-400' : 'text-red-400'">{{ h.status === 'used' ? $t('profile.statusUsed') : $t('profile.statusExpired') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 2. 直充使用弹窗 -->
    <UModal v-model:open="showDirectRechargeModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-bolt" class="w-5 h-5 text-green-400" />
            {{ $t('profile.useNowTitle', { name: activeRechargeItem?.name }) }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showDirectRechargeModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-4">
          <div class="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-xs text-zinc-300 flex items-start gap-2">
            <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
            <span>{{ $t('profile.directWarning') }}</span>
          </div>

          <div class="space-y-3 bg-white/5 border border-white/10 rounded-xl p-4">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400 font-medium">{{ $t('profile.accountType') }} <span class="text-red-400">*</span></label>
              <div class="flex gap-2">
                <button
                  class="flex-1 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer"
                  :class="rechargeForm.accountType === 'qq' ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700]' : 'bg-white/5 border-white/10 text-zinc-400'"
                  @click="rechargeForm.accountType = 'qq'"
                >
                  {{ $t('profile.accountTypeQQ') }}
                </button>
                <button
                  class="flex-1 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer"
                  :class="rechargeForm.accountType === 'wechat' ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700]' : 'bg-white/5 border-white/10 text-zinc-400'"
                  @click="rechargeForm.accountType = 'wechat'"
                >
                  {{ $t('profile.accountTypeWechat') }}
                </button>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs text-zinc-400 font-medium">{{ $t('profile.directAccountLabel') }} <span class="text-red-400">*</span></label>
              <input
                v-model="rechargeForm.account"
                type="text"
                :placeholder="$t('profile.rechargePlaceholder')"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs text-zinc-400 font-medium">{{ $t('profile.gameRegion') }} <span class="text-red-400">*</span></label>
              <USelect
                v-model="rechargeForm.region"
                value-key="value"
                :items="[
                  { label: $t('profile.qqIos'), value: 'ios-qq' },
                  { label: $t('profile.qqAndroid'), value: 'android-qq' },
                  { label: $t('profile.wechatIos'), value: 'ios-wechat' },
                  { label: $t('profile.wechatAndroid'), value: 'android-wechat' }
                ]"
                class="w-full"
              />
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showDirectRechargeModal = false">
            {{ $t('profile.cancel') }}
          </button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 active:scale-95 cursor-pointer" @click="submitDirectRecharge">
            {{ $t('profile.confirmRecharge') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- 3. 交易记录 Modal -->
    <UModal v-model:open="showTxHistoryModal" :ui="{ content: 'max-w-xl' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-clock" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('profile.txHistory') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showTxHistoryModal = false">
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
              {{ filter === 'all' ? ('profile.txStatementAll') : filter === 'recharge' ? ('profile.txStatementRecharge') : ('profile.txStatementExpense') }}
            </button>
          </div>

          <div class="max-h-80 overflow-y-auto pr-1">
            <div v-if="txLoading" class="text-center py-8 text-xs text-zinc-400">{{ $t('common.loading') }}</div>
            <table v-else-if="txList.length > 0" class="w-full text-xs text-left">
              <thead class="text-zinc-400 border-b border-white/10">
                <tr>
                  <th class="py-2">{{ $t('profile.txTime') }}</th>
                  <th class="py-2">{{ $t('profile.txType') }}</th>
                  <th class="py-2">{{ $t('profile.txAmount') }}</th>
                  <th class="py-2 text-right">{{ $t('profile.txStatus') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                <tr v-for="(tx, idx) in txList" :key="idx" class="text-zinc-300">
                  <td class="py-2.5">{{ tx.time }}</td>
                  <td class="py-2.5 font-medium text-white">{{ tx.title }}</td>
                  <td class="py-2.5 font-bold" :class="tx.amount.startsWith('+') ? 'text-green-400' : 'text-zinc-200'">{{ tx.amount }}</td>
                  <td class="py-2.5 text-right font-semibold text-green-400">{{ $t('profile.txCompleted') }}</td>
                </tr>
              </tbody>
            </table>
            <div v-else class="text-center py-8 text-xs text-zinc-400">{{ $t('profile.noTxHistory') }}</div>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 4. 收货管理（接收账号簿） Modal -->
    <UModal v-model:open="showReceivingModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-inbox-stack" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('profile.receivingManagementHeader') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showReceivingModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-4">
          <div v-if="receivingAccountsLoading" class="text-center py-6 text-xs text-zinc-400">{{ $t('profile.loadingReceiving') }}</div>

          <div v-else class="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div
              v-for="acc in receivingAccountsList"
              :key="acc.id || acc.content"
              class="p-3.5 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between hover:bg-white/10 transition-all"
            >
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-white">{{ acc.label || (acc.accountType === 'email' ? ('profile.receivingEmailLabel') : ('profile.receivingPhoneLabel')) }}</span>
                  <span v-if="acc.isDefault" class="text-[10px] px-2 py-0.5 rounded-full bg-[#ffd700]/15 text-[#ffd700] border border-[#ffd700]/30 font-semibold">
                    {{ $t('profile.defaultBadge') }}
                  </span>
                </div>
                <div class="text-xs font-mono text-zinc-400">{{ acc.content }}</div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  v-if="!acc.isDefault && acc.id"
                  class="text-xs text-zinc-400 hover:text-[#ffd700] cursor-pointer"
                  @click="handleSetDefaultReceivingAccount(acc.id)"
                >
                  {{ $t('profile.setDefault') }}
                </button>
                <button
                  v-if="!acc.readOnly && acc.id"
                  class="text-xs text-red-400 hover:underline cursor-pointer"
                  @click="handleDeleteReceivingAccount(acc.id)"
                >
                  {{ $t('profile.delete') }}
                </button>
              </div>
            </div>

            <div v-if="receivingAccountsList.length === 0" class="text-center py-6 text-xs text-zinc-400">
              {{ $t('profile.noReceiving') }}
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="w-full">
          <button
            class="w-full py-2.5 bg-[#ffd700]/15 border border-[#ffd700]/30 text-[#ffd700] font-bold text-xs rounded-xl hover:bg-[#ffd700]/25 cursor-pointer transition-all flex items-center justify-center gap-1.5"
            @click="showAddReceivingModal = true"
          >
            <UIcon name="i-heroicons-plus" class="w-4 h-4" />
            {{ $t('profile.addNewReceiving') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- 4.1 新增接收账号 Modal -->
    <UModal v-model:open="showAddReceivingModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white">{{ $t('profile.addReceivingModalTitle') }}</h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showAddReceivingModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.accountLabelTitle') }}</label>
            <input v-model="addReceivingForm.label" type="text" :placeholder="$t('profile.accountLabelPlaceholder')" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
          </div>

          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.accountTypeTitle') }}</label>
            <USelect
              v-model="addReceivingForm.accountType"
              value-key="value"
              :items="[
                { label: $t('profile.accountTypeEmailOpt'), value: 'email' },
                { label: $t('profile.accountTypePhoneOpt'), value: 'phone' }
              ]"
              class="w-full"
            />
          </div>

          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.accountContentTitle') }}</label>
            <input v-model="addReceivingForm.content" type="text" :placeholder="addReceivingForm.accountType === 'email' ? $t('profile.accountEmailPlaceholder') : $t('profile.accountPhonePlaceholder')" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showAddReceivingModal = false">{{ $t('profile.cancel') }}</button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer" @click="submitAddReceivingAccount">{{ $t('profile.submitSave') }}</button>
        </div>
      </template>
    </UModal>

    <!-- 5. 我的收藏 Modal -->
    <UModal v-model:open="showFavoritesModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-heart" class="w-5 h-5 text-red-500" />
            {{ $t('profile.favoritesModalTitle') }} ({{ favoritesList.length }})
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showFavoritesModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-4">
          <div v-if="favLoading" class="text-center py-8 text-xs text-zinc-400">{{ $t('common.loading') }}</div>
          <div v-else-if="favoritesList.length > 0" class="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div v-for="fav in favoritesList" :key="fav.id" class="flex items-center justify-between p-3.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl overflow-hidden">
                  <img v-if="fav.image" :src="fav.image" class="w-full h-full object-cover" />
                  <span v-else>{{ fav.icon || '🎮' }}</span>
                </div>
                <div>
                  <div class="text-sm font-bold text-white">{{ fav.name }}</div>
                  <div class="text-xs text-[#ffd700] font-semibold mt-0.5">{{ fav.price }}</div>
                </div>
              </div>
              <button class="px-3.5 py-1.5 bg-[#ffd700] text-[#0a0a0f] font-bold text-xs rounded-lg hover:bg-[#e6a800] cursor-pointer" @click="navigateTo(`/product-detail/${fav.id}`)">
                {{ $t('profile.goToBuy') }}
              </button>
            </div>
          </div>
          <div v-else class="text-center py-8 text-xs text-zinc-400">{{ $t('profile.noFavorites') }}</div>
        </div>
      </template>
    </UModal>

    <!-- 6. 账号安全 Modal -->
    <UModal v-model:open="showSecurityModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-shield-check" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('profile.securityModalTitle') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showSecurityModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <!-- 1. 登录密码 -->
          <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700]">
                <UIcon name="i-heroicons-lock-closed" class="w-5 h-5" />
              </div>
              <div>
                <div class="text-xs font-bold text-white">{{ $t('profile.loginPassword') }}</div>
                <div class="text-[11px] text-zinc-400 mt-0.5">{{ $t('profile.loginPasswordTip') }}</div>
              </div>
            </div>
            <button class="px-3 py-1 bg-white/10 border border-white/15 rounded-lg text-xs text-white hover:bg-white/15 cursor-pointer" @click="showChangePwdModal = true">
              {{ $t('profile.modify') }}
            </button>
          </div>

          <!-- 2. 支付密码 -->
          <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700]">
                <UIcon name="i-heroicons-credit-card" class="w-5 h-5" />
              </div>
              <div>
                <div class="text-xs font-bold text-white">{{ $t('profile.payPassword') }}</div>
                <div class="text-[11px] text-zinc-400 mt-0.5">{{ $t('profile.payPasswordTip') }}</div>
              </div>
            </div>
            <button
              class="px-3 py-1 rounded-lg text-xs cursor-pointer font-semibold transition-all"
              :class="hasPaymentPassword ? 'bg-white/10 border border-white/15 text-white hover:bg-white/15' : 'bg-[#ffd700]/15 border border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/25'"
              @click="hasPaymentPassword ? (showChangePayPwdModal = true) : (showSetPayPwdModal = true)"
            >
              {{ hasPaymentPassword ? ('profile.modify') : ('profile.set') }}
            </button>
          </div>

          <!-- 3. 绑定手机 -->
          <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700]">
                <UIcon name="i-heroicons-device-phone-mobile" class="w-5 h-5" />
              </div>
              <div>
                <div class="text-xs font-bold text-white">{{ $t('profile.phoneBinding') }}</div>
                <div class="text-[11px] text-zinc-400 mt-0.5 font-mono">{{ maskedPhone }}</div>
              </div>
            </div>
            <button class="px-3 py-1 bg-white/10 border border-white/15 rounded-lg text-xs text-white hover:bg-white/15 cursor-pointer" @click="showBindPhoneModal = true">
              {{ userPhone ? ('profile.replace') : ('profile.bind') }}
            </button>
          </div>

          <!-- 4. 绑定邮箱 -->
          <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700]">
                <UIcon name="i-heroicons-envelope" class="w-5 h-5" />
              </div>
              <div>
                <div class="text-xs font-bold text-white">{{ $t('profile.emailBinding') }}</div>
                <div class="text-[11px] text-zinc-400 mt-0.5 font-mono">{{ maskedEmail }}</div>
              </div>
            </div>
            <button class="px-3 py-1 bg-white/10 border border-white/15 rounded-lg text-xs text-white hover:bg-white/15 cursor-pointer" @click="showBindEmailModal = true">
              {{ userEmail ? ('profile.replace') : ('profile.bind') }}
            </button>
          </div>

          <!-- 5. 实名认证 -->
          <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700]">
                <UIcon name="i-heroicons-user-check" class="w-5 h-5" />
              </div>
              <div>
                <div class="text-xs font-bold text-white">{{ $t('profile.realnameAuth') }}</div>
                <div class="text-[11px] text-zinc-400 mt-0.5">{{ $t('profile.realnameAuthDesc') }}</div>
              </div>
            </div>
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
              <UIcon name="i-heroicons-check-circle" class="w-3.5 h-3.5" />
              {{ $t('profile.verified') }}
            </span>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="w-full">
          <button
            class="w-full py-2.5 border border-red-500/40 bg-red-500/10 text-red-400 font-bold text-xs rounded-xl hover:bg-red-500/20 cursor-pointer transition-all flex items-center justify-center gap-1.5"
            @click="showDeleteAccountModal = true"
          >
            <UIcon name="i-heroicons-trash" class="w-4 h-4" />
            {{ $t('profile.deactivateAccount') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal A: 修改登录密码 -->
    <UModal v-model:open="showChangePwdModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white">{{ $t('profile.changePassword') }}</h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showChangePwdModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.oldPassword') }}</label>
            <input v-model="changePwdForm.oldPassword" type="password" :placeholder="$t('profile.oldPasswordPlaceholder')" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.newPassword') }}</label>
            <input v-model="changePwdForm.newPassword" type="password" :placeholder="$t('profile.newPasswordPlaceholder')" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showChangePwdModal = false">{{ $t('profile.cancel') }}</button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer" @click="submitChangePassword">{{ $t('profile.submitChange') }}</button>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal B: 首次设置支付密码 -->
    <UModal v-model:open="showSetPayPwdModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white">{{ $t('profile.setPayPwdModalTitle') }}</h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showSetPayPwdModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.payPinLabel') }}</label>
            <input
              v-model="setPayPwdForm.password"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              :placeholder="$t('profile.enter6DigitPin')"
              class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              @keyup.enter="submitSetPayPassword"
            />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.confirmPayPinLabel') }}</label>
            <input
              v-model="setPayPwdForm.confirmPassword"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              :placeholder="$t('profile.confirm6DigitPin')"
              class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              @keyup.enter="submitSetPayPassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showSetPayPwdModal = false">{{ $t('profile.cancel') }}</button>
          <button
            class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            :disabled="setPayPwdLoading"
            @click="submitSetPayPassword"
          >
            <UIcon v-if="setPayPwdLoading" name="i-heroicons-arrow-path" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ $t('profile.confirmSet') }}</span>
          </button>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal C: 修改支付密码 -->
    <UModal v-model:open="showChangePayPwdModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white">{{ $t('profile.changePayPwdModalTitle') }}</h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showChangePayPwdModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.oldPayPinLabel') }}</label>
            <input
              v-model="changePayPwdForm.oldPassword"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              :placeholder="$t('profile.old6DigitPin')"
              class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              @keyup.enter="submitChangePayPassword"
            />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.newPayPinLabel') }}</label>
            <input
              v-model="changePayPwdForm.newPassword"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              :placeholder="$t('profile.new6DigitPin')"
              class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              @keyup.enter="submitChangePayPassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showChangePayPwdModal = false">{{ $t('profile.cancel') }}</button>
          <button
            class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
            :disabled="changePayPwdLoading"
            @click="submitChangePayPassword"
          >
            <UIcon v-if="changePayPwdLoading" name="i-heroicons-arrow-path" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ $t('profile.confirmChange') }}</span>
          </button>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal D: 绑定/换绑手机 -->
    <UModal v-model:open="showBindPhoneModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white">{{ userPhone ? ('profile.changeBindPhoneModalTitle') : ('profile.bindPhoneModalTitle') }}</h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showBindPhoneModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.newPhoneLabel') }}</label>
            <input v-model="bindPhoneForm.phone" type="tel" :placeholder="$t('profile.phonePlaceholder')" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.smsCode') }}</label>
            <div class="flex gap-2">
              <input v-model="bindPhoneForm.code" type="text" :placeholder="$t('profile.codePlaceholder')" class="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
              <button
                class="px-4 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border transition-all"
                :class="phoneCodeCooldown > 0 ? 'bg-white/5 border-white/10 text-zinc-500 cursor-not-allowed' : 'bg-[#ffd700]/15 border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/25'"
                :disabled="phoneCodeCooldown > 0"
                @click="sendPhoneSmsCode"
              >
                {{ phoneCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: phoneCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showBindPhoneModal = false">{{ $t('profile.cancel') }}</button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer" @click="submitBindPhone">{{ $t('profile.confirmBind') }}</button>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal E: 绑定/换绑邮箱 -->
    <UModal v-model:open="showBindEmailModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white">{{ userEmail ? $t('profile.changeBindEmailModalTitle') : $t('profile.bindEmailModalTitle') }}</h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showBindEmailModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.newEmailLabel') }}</label>
            <input v-model="bindEmailForm.email" type="email" :placeholder="$t('profile.emailPlaceholder')" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
          </div>
          <div class="space-y-1">
            <label class="text-xs text-zinc-400">{{ $t('profile.emailCode') }}</label>
            <div class="flex gap-2">
              <input v-model="bindEmailForm.code" type="text" :placeholder="$t('profile.codePlaceholder')" class="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
              <button
                class="px-4 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border transition-all"
                :class="emailCodeCooldown > 0 ? 'bg-white/5 border-white/10 text-zinc-500 cursor-not-allowed' : 'bg-[#ffd700]/15 border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/25'"
                :disabled="emailCodeCooldown > 0"
                @click="sendEmailVerifyCode"
              >
                {{ emailCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: emailCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showBindEmailModal = false">{{ $t('profile.cancel') }}</button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer" @click="submitBindEmail">{{ $t('profile.confirmBind') }}</button>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal F: 注销账号 Confirm -->
    <UModal v-model:open="showDeleteAccountModal" :ui="{ content: 'max-w-sm border-red-500/40' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-red-400 flex items-center gap-2">
            <UIcon name="i-heroicons-exclamation-triangle" class="w-5 h-5 text-red-500" />
            {{ $t('profile.deactivateConfirmTitle') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showDeleteAccountModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3 text-xs text-zinc-300 leading-relaxed">
          <p>{{ $t('profile.deactivateWarning1') }}<span class="text-red-400 font-bold">{{ $t('profile.deactivateWarningHighlight') }}</span>。</p>
          <p class="text-zinc-400">{{ $t('profile.deactivateWarning2') }}</p>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showDeleteAccountModal = false">
            {{ $t('profile.cancel') }}
          </button>
          <button class="px-5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 active:scale-95 transition-all cursor-pointer" @click="submitDeleteAccount">
            {{ $t('profile.confirmDeactivate') }}
          </button>
        </div>
      </template>
    </UModal>

    <!-- 7. 系统设置 Modal -->
    <UModal v-model:open="showSettingsModal" :ui="{ content: 'max-w-md' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-cog-6-tooth" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('profile.settingsModalTitle') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showSettingsModal = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-3">
          <div class="flex items-center justify-between p-3.5 bg-white/5 border border-white/10 rounded-xl">
            <div>
              <div class="text-xs font-medium text-white">{{ $t('profile.languageSetting') }}</div>
              <div class="text-[11px] text-zinc-400 mt-0.5">{{ currentSelectedLangName }}</div>
            </div>
            
            <div class="relative">
              <select
                v-model="settingsForm.language"
                class="bg-white/10 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white appearance-none pr-8 cursor-pointer focus:outline-none focus:border-[#ffd700] hover:bg-white/15 transition-all"
              >
                <option
                  v-for="loc in availableLanguages"
                  :key="loc.code"
                  :value="loc.code"
                  class="bg-[#14141e] text-white py-1"
                >
                  {{ loc.name }} ({{ loc.code }})
                </option>
              </select>
              <UIcon name="i-heroicons-chevron-up-down" class="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div class="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
            <span class="text-xs font-medium text-white">{{ $t('profile.orderPushNotification') }}</span>
            <USwitch v-model="settingsForm.pushNotification" color="primary" />
          </div>

          <div class="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
            <span class="text-xs font-medium text-white">{{ $t('profile.smsNotification') }}</span>
            <USwitch v-model="settingsForm.smsNotification" color="primary" />
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showSettingsModal = false">{{ $t('profile.cancel') }}</button>
          <button class="px-5 py-2 rounded-xl bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-xs hover:opacity-90 cursor-pointer" @click="submitSaveSettings">{{ $t('profile.saveSettings') }}</button>
        </div>
      </template>
    </UModal>

    <!-- 9. 退出登录 Confirm Modal -->
    <UModal v-model:open="showLogoutConfirm" :ui="{ content: 'max-w-sm border-red-500/30' }">
      <template #header>
        <div class="flex items-center justify-between w-full">
          <h3 class="text-base font-bold text-white flex items-center gap-2">
            <UIcon name="i-heroicons-arrow-left-on-rectangle" class="w-5 h-5 text-[#ffd700]" />
            {{ $t('profile.logoutConfirmTitle') }}
          </h3>
          <button class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer" @click="showLogoutConfirm = false">
            <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
          </button>
        </div>
      </template>
      <template #body>
        <div class="space-y-2 text-xs text-zinc-300">
          <p class="font-semibold text-white text-sm">{{ $t('profile.logoutConfirmMessage') }}</p>
          <p class="text-zinc-400">{{ $t('profile.logoutConfirmSub') }}</p>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2.5 w-full">
          <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showLogoutConfirm = false">
            {{ $t('profile.cancel') }}
          </button>
          <button class="px-5 py-2 rounded-xl bg-red-500 text-white font-bold text-xs hover:bg-red-600 active:scale-95 transition-all cursor-pointer" @click="handleLogout">
            {{ $t('profile.confirmLogout') }}
          </button>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProfileReply } from '~/generated/api/consumer_bff.pb'
import { normalizeLocale, useRegionLangStore } from '~/stores/regionLang'

definePageMeta({ middleware: 'auth' })

const { t, locale, locales, setLocale } = useI18n()
const globalApi = useGlobalApi()
const regionLangStore = useRegionLangStore()

const apiLanguages = ref<{ code: string; name: string }[]>([])

const availableLanguages = computed(() => {
  if (apiLanguages.value.length > 0) {
    return apiLanguages.value
  }
  if (Array.isArray(locales.value)) {
    return locales.value.map((l: any) => {
      if (typeof l === 'string') {
        return { code: normalizeLocale(l), name: l }
      }
      return { code: normalizeLocale(l.code), name: l.name || l.code }
    })
  }
  return [
    { code: 'zh-CN', name: '简体中文' },
    { code: 'en-US', name: 'English' },
  ]
})

const currentSelectedLangName = computed(() => {
  const found = availableLanguages.value.find(l => l.code === settingsForm.language)
  return found ? `${found.name} (${found.code})` : settingsForm.language
})
const authStore = useAuthStore()
const authApi = useAuthApi()
const balanceApi = useBalanceApi()
const couponApi = useCouponApi()
const orderApi = useOrderApi()
const productApi = useProductApi()
const router = useRouter()
const toast = useToast()

const profile = ref<ProfileReply | null>(null)
const balanceAmount = ref<string | number>('5545400')
const availableCouponsCount = ref(2)
const totalOrdersCount = ref(17)
const pendingOrdersCount = ref(2)
const processingOrdersCount = ref(3)
const completedOrdersCount = ref(12)

const loading = ref(true)
const error = ref('')

// Modals State
const showRedeemModal = ref(false)
const showDirectRechargeModal = ref(false)
const showTxHistoryModal = ref(false)
const showReceivingModal = ref(false)
const showFavoritesModal = ref(false)
const showSecurityModal = ref(false)
const showSettingsModal = ref(false)
const showBalanceModal = ref(false)
const showLogoutConfirm = ref(false)

// Receiving Accounts Book state
const receivingAccountsLoading = ref(false)
const receivingAccountsList = ref<any[]>([])
const showAddReceivingModal = ref(false)
const addReceivingForm = reactive({
  label: '',
  accountType: 'email',
  content: '',
})

// Security Sub-Modals State
const showChangePwdModal = ref(false)
const showSetPayPwdModal = ref(false)
const showChangePayPwdModal = ref(false)
const showBindPhoneModal = ref(false)
const showBindEmailModal = ref(false)
const showDeleteAccountModal = ref(false)

const hasPaymentPassword = ref(false)
const setPayPwdLoading = ref(false)
const changePayPwdLoading = ref(false)

watch(showSetPayPwdModal, (val) => {
  if (!val) {
    setPayPwdForm.password = ''
    setPayPwdForm.confirmPassword = ''
  }
})

watch(showChangePayPwdModal, (val) => {
  if (!val) {
    changePayPwdForm.oldPassword = ''
    changePayPwdForm.newPassword = ''
  }
})

// Code Cooldowns
const phoneCodeCooldown = ref(0)
const emailCodeCooldown = ref(0)
let phoneTimer: any = null
let emailTimer: any = null

// User Computed
const userPhone = computed(() => authStore.user?.phone || (profile.value as any)?.phone || '')
const userEmail = computed(() => authStore.user?.email || (profile.value as any)?.email || '')

const maskedPhone = computed(() => {
  if (!userPhone.value) return t('profile.unbound')
  return userPhone.value.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
})

const maskedEmail = computed(() => {
  if (!userEmail.value) return t('profile.unbound')
  const [name, domain] = userEmail.value.split('@')
  if (!domain) return userEmail.value
  const maskedName = name.length > 2 ? name.slice(0, 2) + '***' : name + '***'
  return `${maskedName}@${domain}`
})

// Security Forms
const changePwdForm = reactive({ oldPassword: '', newPassword: '' })
const setPayPwdForm = reactive({ password: '', confirmPassword: '' })
const changePayPwdForm = reactive({ oldPassword: '', newPassword: '' })
const bindPhoneForm = reactive({ phone: '', code: '' })
const bindEmailForm = reactive({ email: '', code: '' })

// Settings Form
const settingsForm = reactive({
  language: (locale.value as string) || 'zh-CN',
  pushNotification: true,
  smsNotification: true,
  darkMode: true,
})

// Forms & Tab State
const redeemCode = ref('')
const redeemTab = ref<'available' | 'history'>('available')
const activeRechargeItem = ref<any>(null)
const rechargeForm = reactive({
  accountType: 'qq',
  account: '',
  region: 'ios-qq',
})

const txFilter = ref('all')
const txLoading = ref(false)
const txList = ref<any[]>([])

const favLoading = ref(false)
const favoritesList = ref<any[]>([])

const securityForm = reactive({
  oldPassword: '',
  newPassword: '',
})

// Mock lists fallback
const redeemAvailableList = [
  { id: '1', name: '王者荣耀点券直充', icon: '🎮', type: 'direct', desc: '企业福利 · 价值 ¥68 · 直接充入游戏账号' },
  { id: '2', name: '视频VIP月卡', icon: '🎬', type: 'card', desc: '企业福利 · 价值 ¥30 · 卡密使用' },
  { id: '3', name: '音乐会员季卡', icon: '🎵', type: 'card', desc: '企业福利 · 价值 ¥45 · 卡密使用' },
  { id: '4', name: '外卖会员月卡', icon: '🍔', type: 'direct', desc: '企业福利 · 价值 ¥25 · 手机号直充' },
  { id: '5', name: 'Steam充值卡 ¥50', icon: '🎮', type: 'card', desc: '企业福利 · 价值 ¥50 · 卡密使用' },
]

const redeemHistoryList = [
  { time: '2026-07-10 14:30', name: '视频VIP月卡', type: 'card', status: 'used' },
  { time: '2026-07-08 10:20', name: '王者荣耀点券', type: 'direct', status: 'used' },
  { time: '2026-07-05 09:15', name: '音乐会员月卡', type: 'card', status: 'used' },
  { time: '2026-06-28 16:45', name: '外卖会员月卡', type: 'direct', status: 'expired' },
]



const displayBalance = computed(() => {
  const num = Number(balanceAmount.value) / 100
  return `$${num.toFixed(2)} USD`
})

function onBalanceUpdated(newBalanceCents: string) {
  balanceAmount.value = newBalanceCents
  fetchData()
}

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const p = await authApi.getProfile()
    profile.value = p
    if ((p as any).hasPaymentPassword !== undefined) {
      hasPaymentPassword.value = Boolean((p as any).hasPaymentPassword)
    } else if ((p as any).hasPayPassword !== undefined) {
      hasPaymentPassword.value = Boolean((p as any).hasPayPassword)
    } else if ((p as any).isSetPaymentPassword !== undefined) {
      hasPaymentPassword.value = Boolean((p as any).isSetPaymentPassword)
    }
    if (p.couponCount !== undefined) availableCouponsCount.value = Number(p.couponCount) || 0
    if (p.orderCount !== undefined) totalOrdersCount.value = Number(p.orderCount) || 0
    if (p.settings) {
      if (p.settings.language) settingsForm.language = normalizeLocale(p.settings.language)
      if (p.settings.pushNotification !== undefined) settingsForm.pushNotification = p.settings.pushNotification
      if (p.settings.smsNotification !== undefined) settingsForm.smsNotification = p.settings.smsNotification
      if (p.settings.darkMode !== undefined) settingsForm.darkMode = p.settings.darkMode
    }
  } catch (err: any) {
    // Graceful fallback
  }

  // Global Languages API
  try {
    const langRes = await globalApi.listLanguages().catch(() => null)
    if (langRes && langRes.items && langRes.items.length > 0) {
      apiLanguages.value = langRes.items.map(l => ({
        code: normalizeLocale(l.code),
        name: l.nativeName || l.name || l.code,
      }))
    }
  } catch {}

  // Balance API
  try {
    const bal = await balanceApi.getBalance()
    if (bal && (bal as any).balanceAmount !== undefined) {
      balanceAmount.value = (bal as any).balanceAmount
    }
  } catch {
    // Keep mock fallback
  }

  // Coupon API
  try {
    const c = await couponApi.listCoupons('available')
    if (c.items) availableCouponsCount.value = c.items.length
  } catch {}

  // Orders Count
  try {
    const ords = await orderApi.listOrders({ page: 1, pageSize: 50 })
    if (ords.items) {
      totalOrdersCount.value = Number(ords.total) || ords.items.length
      pendingOrdersCount.value = ords.items.filter((o: any) => o.status === 'pending_payment' || o.status === 'wait_pay').length
      processingOrdersCount.value = ords.items.filter((o: any) => o.status === 'paid' || o.status === 'delivered' || o.status === 'shipped').length
      completedOrdersCount.value = ords.items.filter((o: any) => o.status === 'completed').length
    }
  } catch {}

  loading.value = false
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
    const res = await balanceApi.listWalletTransactions({ tab: txFilter.value as any })
    if (res.items) {
      txList.value = res.items.map((t: any) => ({
        time: (t.createdAt || '').replace('T', ' ').slice(0, 16),
        title: t.summary || t.bizType || t('profile.defaultTxTitle'),
        amount: `${t.direction === 'in' ? '+' : '-'}$${(Number(t.amount || 0) / 100).toFixed(2)}`,
        type: t.direction === 'in' ? 'recharge' : 'expense'
      }))
    } else {
      txList.value = []
    }
  } catch {
    txList.value = []
  } finally {
    txLoading.value = false
  }
}

async function openFavoritesModal() {
  showFavoritesModal.value = true
  favLoading.value = true
  try {
    const res = await productApi.listFavorites({ page: 1, pageSize: 20 })
    if (res.items) {
      favoritesList.value = res.items.map((f: any) => ({
        id: f.productId,
        name: f.title || f.name || t('profile.defaultFavName'),
        price: `$${(Number(f.minPrice || 0) / 100).toFixed(2)}`,
        image: f.coverImage,
        icon: '🎮'
      }))
    } else {
      favoritesList.value = []
    }
  } catch {
    favoritesList.value = []
  } finally {
    favLoading.value = false
  }
}

function submitRedeemCode() {
  if (!redeemCode.value) return
  toast.add({ title: t('profile.toastRedeemSuccess'), description: t('profile.toastRedeemSuccessDesc', { code: redeemCode.value }), color: 'success', icon: 'i-heroicons-check-circle' })
  redeemCode.value = ''
}

function openDirectRecharge(item: any) {
  if (item.type === 'card') {
    const code = `XXXX-XXXX-XXXX-${Math.floor(1000 + Math.random() * 9000)}`
    toast.add({ title: t('profile.toastCardSent'), description: t('profile.toastCardSentDesc', { code }), color: 'success', icon: 'i-heroicons-key' })
    return
  }
  activeRechargeItem.value = item
  showDirectRechargeModal.value = true
}

function submitDirectRecharge() {
  if (!rechargeForm.account) {
    toast.add({ title: t('profile.toastEnterAccount'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  toast.add({ title: t('profile.toastRechargeSubmitted'), description: t('profile.toastRechargeSubmittedDesc', { account: rechargeForm.account }), color: 'success', icon: 'i-heroicons-check-circle' })
  showDirectRechargeModal.value = false
}

async function submitChangePassword() {
  if (!changePwdForm.oldPassword || !changePwdForm.newPassword) {
    toast.add({ title: t('profile.toastFillPasswords'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  try {
    await authApi.changePassword({ oldPassword: changePwdForm.oldPassword, newPassword: changePwdForm.newPassword })
    toast.add({ title: t('profile.toastPasswordChanged'), description: t('profile.toastPasswordChangedDesc'), color: 'success', icon: 'i-heroicons-check-circle' })
    showChangePwdModal.value = false
    changePwdForm.oldPassword = ''
    changePwdForm.newPassword = ''
  } catch (err: any) {
    toast.add({ title: t('profile.toastPasswordChangeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function submitSetPayPassword() {
  if (!setPayPwdForm.password || setPayPwdForm.password.length !== 6 || !/^\d{6}$/.test(setPayPwdForm.password)) {
    toast.add({ title: t('profile.toastEnter6DigitPin'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  if (setPayPwdForm.password !== setPayPwdForm.confirmPassword) {
    toast.add({ title: t('profile.toastPinMismatch'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  setPayPwdLoading.value = true
  try {
    await authApi.setPaymentPassword({ password: setPayPwdForm.password })
    toast.add({ title: t('profile.toastPinSet'), color: 'success', icon: 'i-heroicons-check-circle' })
    hasPaymentPassword.value = true
    showSetPayPwdModal.value = false
    setPayPwdForm.password = ''
    setPayPwdForm.confirmPassword = ''
  } catch (err: any) {
    toast.add({ title: t('profile.toastPinSetFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    setPayPwdLoading.value = false
  }
}

async function submitChangePayPassword() {
  if (!changePayPwdForm.oldPassword || changePayPwdForm.oldPassword.length !== 6 || !/^\d{6}$/.test(changePayPwdForm.oldPassword)) {
    toast.add({ title: t('profile.toastEnterOldPin'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  if (!changePayPwdForm.newPassword || changePayPwdForm.newPassword.length !== 6 || !/^\d{6}$/.test(changePayPwdForm.newPassword)) {
    toast.add({ title: t('profile.toastEnterNewPin'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  changePayPwdLoading.value = true
  try {
    await authApi.changePaymentPassword({ oldPassword: changePayPwdForm.oldPassword, newPassword: changePayPwdForm.newPassword })
    toast.add({ title: t('profile.toastPinChanged'), color: 'success', icon: 'i-heroicons-check-circle' })
    showChangePayPwdModal.value = false
    changePayPwdForm.oldPassword = ''
    changePayPwdForm.newPassword = ''
  } catch (err: any) {
    toast.add({ title: t('profile.toastPinChangeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  } finally {
    changePayPwdLoading.value = false
  }
}

async function sendPhoneSmsCode() {
  if (!bindPhoneForm.phone) {
    toast.add({ title: t('profile.toastEnterPhone'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  try {
    await authApi.sendSmsCode({ phone: bindPhoneForm.phone, scene: 'payment' })
    toast.add({ title: t('profile.toastCodeSentPhone'), color: 'info', icon: 'i-heroicons-paper-airplane' })
    phoneCodeCooldown.value = 60
    phoneTimer = setInterval(() => {
      phoneCodeCooldown.value--
      if (phoneCodeCooldown.value <= 0) clearInterval(phoneTimer)
    }, 1000)
  } catch (err: any) {
    toast.add({ title: t('profile.toastSendCodeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function submitBindPhone() {
  if (!bindPhoneForm.phone || !bindPhoneForm.code) {
    toast.add({ title: t('profile.toastFillPhoneAndCode'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  try {
    await authApi.bindPhone({ phone: bindPhoneForm.phone, code: bindPhoneForm.code })
    toast.add({ title: t('profile.toastPhoneBound'), color: 'success', icon: 'i-heroicons-check-circle' })
    showBindPhoneModal.value = false
    bindPhoneForm.phone = ''
    bindPhoneForm.code = ''
    fetchData()
  } catch (err: any) {
    toast.add({ title: t('profile.toastPhoneBindFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function sendEmailVerifyCode() {
  if (!bindEmailForm.email) {
    toast.add({ title: t('profile.toastEnterEmail'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  try {
    await authApi.sendEmailCode({ email: bindEmailForm.email, scene: 'bind_email' })
    toast.add({ title: t('profile.toastCodeSentEmail'), color: 'info', icon: 'i-heroicons-paper-airplane' })
    emailCodeCooldown.value = 60
    emailTimer = setInterval(() => {
      emailCodeCooldown.value--
      if (emailCodeCooldown.value <= 0) clearInterval(emailTimer)
    }, 1000)
  } catch (err: any) {
    toast.add({ title: t('profile.toastSendCodeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function submitBindEmail() {
  if (!bindEmailForm.email || !bindEmailForm.code) {
    toast.add({ title: t('profile.toastFillEmailAndCode'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  try {
    await authApi.bindEmail({ email: bindEmailForm.email, code: bindEmailForm.code })
    toast.add({ title: t('profile.toastEmailBound'), color: 'success', icon: 'i-heroicons-check-circle' })
    showBindEmailModal.value = false
    bindEmailForm.email = ''
    bindEmailForm.code = ''
    fetchData()
  } catch (err: any) {
    toast.add({ title: t('profile.toastEmailBindFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function submitDeleteAccount() {
  try {
    await authApi.deleteAccount()
    toast.add({ title: t('profile.toastDeactivated'), description: t('profile.toastDeactivatedDesc'), color: 'success', icon: 'i-heroicons-check-circle' })
    authStore.logout()
    router.push('/login')
  } catch (err: any) {
    toast.add({ title: t('profile.toastDeactivateFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
    showDeleteAccountModal.value = false
  }
}

async function submitSaveSettings() {
  try {
    const normLang = normalizeLocale(settingsForm.language)
    await authApi.updateSettings({
      language: normLang,
      pushNotification: settingsForm.pushNotification,
      smsNotification: settingsForm.smsNotification,
      darkMode: settingsForm.darkMode,
    })
    regionLangStore.setRegionAndLang({ lang: normLang })
    if (normLang && normLang !== locale.value) {
      await setLocale(normLang as any)
    }
    toast.add({ title: t('profile.toastSettingsSaved'), color: 'success', icon: 'i-heroicons-check-circle' })
    showSettingsModal.value = false
  } catch (err: any) {
    toast.add({ title: t('profile.toastSaveFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function openReceivingModal() {
  showReceivingModal.value = true
  fetchReceivingAccounts()
}

function getFallbackReceivingAccounts() {
  const userEmail = (authStore.user as any)?.email || (profile.value as any)?.email || 'user@example.com'
  const userPhone = (authStore.user as any)?.phone || (profile.value as any)?.phone
  const items: any[] = []
  if (userEmail) {
    items.push({
      id: '',
      label: t('profile.defaultEmailLabel'),
      accountType: 'email',
      content: userEmail,
      isDefault: true,
      readOnly: true,
    })
  }
  if (userPhone) {
    items.push({
      id: '',
      label: t('profile.defaultPhoneLabel'),
      accountType: 'phone',
      content: userPhone,
      isDefault: false,
      readOnly: true,
    })
  }
  return items
}

async function fetchReceivingAccounts() {
  receivingAccountsLoading.value = true
  try {
    const res = await authApi.listReceivingAccounts()
    if (res && res.items && res.items.length > 0) {
      receivingAccountsList.value = res.items
    } else {
      receivingAccountsList.value = getFallbackReceivingAccounts()
    }
  } catch {
    receivingAccountsList.value = getFallbackReceivingAccounts()
  } finally {
    receivingAccountsLoading.value = false
  }
}

async function handleSetDefaultReceivingAccount(id: string) {
  if (!id) return
  try {
    await authApi.setDefaultReceivingAccount(id)
    toast.add({ title: t('profile.toastDefaultAccountSet'), color: 'success', icon: 'i-heroicons-check-circle' })
    fetchReceivingAccounts()
  } catch (err: any) {
    toast.add({ title: t('profile.toastSetDefaultFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function handleDeleteReceivingAccount(id: string) {
  if (!id) return
  if (!confirm(t('profile.confirmDeleteAccount'))) return
  try {
    await authApi.deleteReceivingAccount(id)
    toast.add({ title: t('profile.toastAccountDeleted'), color: 'neutral', icon: 'i-heroicons-trash' })
    fetchReceivingAccounts()
  } catch (err: any) {
    toast.add({ title: t('profile.toastDeleteFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

async function submitAddReceivingAccount() {
  if (!addReceivingForm.content) {
    toast.add({ title: t('profile.toastFillAccountContent'), color: 'warning', icon: 'i-heroicons-exclamation-triangle' })
    return
  }
  try {
    await authApi.createReceivingAccount({
      label: addReceivingForm.label || (addReceivingForm.accountType === 'email' ? t('profile.receivingEmailLabel') : t('profile.receivingPhoneLabel')),
      accountType: addReceivingForm.accountType,
      content: addReceivingForm.content,
    })
    toast.add({ title: t('profile.toastAccountAdded'), color: 'success', icon: 'i-heroicons-check-circle' })
    showAddReceivingModal.value = false
    addReceivingForm.label = ''
    addReceivingForm.content = ''
    fetchReceivingAccounts()
  } catch (err: any) {
    toast.add({ title: t('profile.toastAddFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-heroicons-x-circle' })
  }
}

function handleLogout() {
  authStore.logout()
  router.push('/login')
}

onMounted(() => {
  fetchData()
  if (authStore.token && !authStore.user) {
    authApi.getMe().then(me => authStore.setUser(me)).catch(() => {})
  }
})
</script>

<style scoped>
.stat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 14px 4px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid transparent;
  border-radius: 14px;
  transition: all 0.2s ease;
  cursor: pointer;
}
.stat-card:hover {
  background: rgba(255, 215, 0, 0.08);
  border-color: rgba(255, 215, 0, 0.2);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 20px;
  cursor: pointer;
  transition: background 0.2s ease;
  text-decoration: none;
}
.menu-item:hover {
  background: rgba(255, 255, 255, 0.04);
}

.menu-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}
.menu-item:hover .menu-icon-wrap {
  background: rgba(255, 215, 0, 0.12);
}
</style>
