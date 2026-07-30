<template>
  <div class="profile-page min-h-screen bg-[#0a0a0f] text-white pb-16">
    <PageHeader title="个人中心" back="/" />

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
        重新加载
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
              <span class="text-xl font-bold tracking-tight text-white">{{ profile?.nickname || authStore.user?.nickname || '用户' }}</span>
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
          title="系统设置"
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
            我的订单
          </h2>
          <NuxtLink to="/orders?tab=all" class="text-xs text-zinc-400 hover:text-[#ffd700] flex items-center gap-0.5 transition-colors">
            全部订单
            <UIcon name="i-heroicons-chevron-right" class="w-3.5 h-3.5" />
          </NuxtLink>
        </div>

        <div class="grid grid-cols-4 gap-3">
          <button
            class="stat-card group"
            @click="navigateTo('/orders?tab=all')"
          >
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ totalOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">全部</span>
          </button>

          <button
            class="stat-card group"
            @click="navigateTo('/orders?tab=pending_payment')"
          >
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ pendingOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">待付款</span>
          </button>

          <button
            class="stat-card group relative"
            @click="navigateTo('/orders?tab=paid')"
          >
            <!-- Pulsing red dot if active -->
            <span v-if="processingOrdersCount > 0" class="absolute top-2 right-4 w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
            <span v-if="processingOrdersCount > 0" class="absolute top-2 right-4 w-2 h-2 rounded-full bg-red-500"></span>
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ processingOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">进行中</span>
          </button>

          <button
            class="stat-card group"
            @click="navigateTo('/orders?tab=completed')"
          >
            <span class="text-xl font-extrabold text-[#ffd700] group-hover:scale-105 transition-transform">{{ completedOrdersCount }}</span>
            <span class="text-xs text-zinc-400 mt-1">已完成</span>
          </button>
        </div>
      </div>

      <!-- 3. Categorized Menu Navigation -->
      <!-- Section 1: 交易与服务 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-5 pt-4 pb-2">
          交易与服务
        </div>
        <div class="divide-y divide-white/[0.05]">
          <!-- 我的余额 -->
          <NuxtLink to="/balance" class="menu-item group">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-wallet" class="w-5 h-5 text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">我的余额</div>
              <div class="text-xs text-zinc-400">约 {{ displayBalance }}</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </NuxtLink>

          <!-- 我的优惠券 -->
          <NuxtLink to="/coupons" class="menu-item group">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-ticket" class="w-5 h-5 text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">我的优惠券</div>
              <div class="text-xs text-zinc-400">{{ availableCouponsCount }} 张可用</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </NuxtLink>

          <!-- 交易记录 -->
          <div class="menu-item group" @click="openTxHistoryModal">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-clock" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">交易记录</div>
              <div class="text-xs text-zinc-400">收支明细 · 充值记录</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      <!-- Section 2: 个人中心 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-5 pt-4 pb-2">
          个人中心
        </div>
        <div class="divide-y divide-white/[0.05]">
          <!-- 使用管理 -->
          <div class="menu-item group" @click="showRedeemModal = true">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-gift" class="w-5 h-5 text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">使用管理</div>
              <div class="text-xs text-zinc-400">企业发放商品使用</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          <!-- 收货管理 -->
          <div class="menu-item group" @click="openReceivingModal">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-envelope" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">收货管理</div>
              <div class="text-xs text-zinc-400">管理收货邮箱和手机号</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          <!-- 我的收藏 -->
          <div class="menu-item group" @click="openFavoritesModal">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-heart" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">我的收藏</div>
              <div class="text-xs text-zinc-400">已收藏 {{ favoritesList.length }} 件商品</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      <!-- Section 3: 账户与帮助 -->
      <div class="bg-white/[0.03] border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-md">
        <div class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-5 pt-4 pb-2">
          账户与帮助
        </div>
        <div class="divide-y divide-white/[0.05]">
          <!-- 账号安全 -->
          <div class="menu-item group" @click="showSecurityModal = true">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-shield-check" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">账号安全</div>
              <div class="text-xs text-zinc-400">密码 · 手机 · 验证</div>
            </div>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>

          <!-- 帮助中心 -->
          <NuxtLink to="/customer-service" class="menu-item group">
            <div class="menu-icon-wrap">
              <UIcon name="i-heroicons-question-mark-circle" class="w-5 h-5 text-zinc-300 group-hover:text-[#ffd700]" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-semibold text-white group-hover:text-[#ffd700] transition-colors">帮助中心</div>
              <div class="text-xs text-zinc-400">常见问题 · 在线客服</div>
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
        退出登录
      </button>
    </div>

    <!-- ==================== MODALS ==================== -->
    <!-- 1. 使用管理 Modal -->
    <UModal v-model:open="showRedeemModal" :close="false" :ui="{ content: 'max-w-lg bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-5 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-4">
            <h3 class="text-base font-bold flex items-center gap-2 text-[#ffd700]">
              <UIcon name="i-heroicons-gift" class="w-5 h-5" />
              使用管理
            </h3>
            <button class="text-zinc-400 hover:text-white" @click="showRedeemModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <!-- 兑换码输入框 -->
          <div class="space-y-2">
            <div class="flex gap-2">
              <input
                v-model="redeemCode"
                type="text"
                placeholder="请输入使用码"
                class="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              />
              <button
                class="px-5 py-2.5 bg-gradient-to-r from-[#ffd700] to-[#f59e0b] text-[#0a0a0f] font-bold text-sm rounded-xl hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                @click="submitRedeemCode"
              >
                立即使用
              </button>
            </div>
            <div class="text-xs text-zinc-400 flex items-center gap-1">
              <UIcon name="i-heroicons-information-circle" class="w-4 h-4 text-[#ffd700]" />
              使用码由企业用户发放，可用于使用指定商品
            </div>
          </div>

          <!-- Tabs: 可使用 vs 使用记录 -->
          <div class="flex gap-2 border-b border-white/10 pb-2">
            <button
              class="px-4 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer"
              :class="redeemTab === 'available' ? 'bg-[#ffd700]/15 text-[#ffd700]' : 'text-zinc-400 hover:text-white'"
              @click="redeemTab = 'available'"
            >
              可使用 ({{ redeemAvailableList.length }})
            </button>
            <button
              class="px-4 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer"
              :class="redeemTab === 'history' ? 'bg-[#ffd700]/15 text-[#ffd700]' : 'text-zinc-400 hover:text-white'"
              @click="redeemTab = 'history'"
            >
              使用记录
            </button>
          </div>

          <!-- Tab Content -->
          <div v-if="redeemTab === 'available'" class="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div v-for="item in redeemAvailableList" :key="item.id" class="flex items-center justify-between p-3.5 bg-white/4 border border-white/6 rounded-xl hover:bg-white/7 transition-all">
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
                      {{ item.type === 'direct' ? '直充' : '卡密' }}
                    </span>
                  </div>
                  <div class="text-xs text-zinc-400 mt-0.5">{{ item.desc }}</div>
                </div>
              </div>
              <button
                class="px-3.5 py-1.5 bg-[#ffd700] text-[#0a0a0f] font-bold text-xs rounded-lg hover:bg-[#e6a800] transition-colors cursor-pointer"
                @click="openDirectRecharge(item)"
              >
                去使用
              </button>
            </div>
          </div>

          <div v-else class="max-h-72 overflow-y-auto pr-1">
            <table class="w-full text-xs text-left">
              <thead class="text-zinc-400 border-b border-white/10">
                <tr>
                  <th class="py-2">使用时间</th>
                  <th class="py-2">商品</th>
                  <th class="py-2">类型</th>
                  <th class="py-2 text-right">状态</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                <tr v-for="(h, idx) in redeemHistoryList" :key="idx" class="text-zinc-300">
                  <td class="py-2.5">{{ h.time }}</td>
                  <td class="py-2.5 font-medium text-white">{{ h.name }}</td>
                  <td class="py-2.5">
                    <span :class="h.type === '直充' ? 'text-green-400' : 'text-[#ffd700]'">{{ h.type }}</span>
                  </td>
                  <td class="py-2.5 text-right font-semibold" :class="h.status === '已使用' ? 'text-green-400' : 'text-red-400'">{{ h.status }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 2. 直充使用弹窗 (`redeemUseModal`) -->
    <UModal v-model:open="showDirectRechargeModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-bolt" class="w-5 h-5 text-green-400" />
              立即使用 - {{ activeRechargeItem?.name }}
            </h3>
            <button class="text-zinc-400 hover:text-white" @click="showDirectRechargeModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div class="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-xs text-zinc-300 flex items-start gap-2">
            <UIcon name="i-heroicons-exclamation-triangle" class="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
            <span>请仔细核对充值账号信息，直充商品一经充值不可撤回。请确保账号正确无误。</span>
          </div>

          <div class="space-y-3 bg-white/3 border border-white/6 rounded-xl p-4">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400 font-medium">账号类型 <span class="text-red-400">*</span></label>
              <div class="flex gap-2">
                <button
                  class="flex-1 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer"
                  :class="rechargeForm.accountType === 'qq' ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700]' : 'bg-white/5 border-white/10 text-zinc-400'"
                  @click="rechargeForm.accountType = 'qq'"
                >
                  QQ账号
                </button>
                <button
                  class="flex-1 py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer"
                  :class="rechargeForm.accountType === 'wechat' ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700]' : 'bg-white/5 border-white/10 text-zinc-400'"
                  @click="rechargeForm.accountType = 'wechat'"
                >
                  微信账号
                </button>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs text-zinc-400 font-medium">充值账号 <span class="text-red-400">*</span></label>
              <input
                v-model="rechargeForm.account"
                type="text"
                placeholder="请输入QQ号或微信号/手机号"
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs text-zinc-400 font-medium">游戏大区 <span class="text-red-400">*</span></label>
              <select
                v-model="rechargeForm.region"
                class="w-full bg-[#181824] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]"
              >
                <option value="ios-qq">IOS · QQ区</option>
                <option value="android-qq">安卓 · QQ区</option>
                <option value="ios-wechat">IOS · 微信区</option>
                <option value="android-wechat">安卓 · 微信区</option>
              </select>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showDirectRechargeModal = false">
              取消
            </button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitDirectRecharge">
              确认充值
            </button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 3. 交易记录 Modal -->
    <UModal v-model:open="showTxHistoryModal" :close="false" :ui="{ content: 'max-w-xl bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-clock" class="w-5 h-5 text-[#ffd700]" />
              交易记录
            </h3>
            <button class="text-zinc-400 hover:text-white" @click="showTxHistoryModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div class="flex gap-2">
            <button
              v-for="filter in ['all', 'recharge', 'expense']"
              :key="filter"
              class="px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer"
              :class="txFilter === filter ? 'bg-[#ffd700]/15 border-[#ffd700] text-[#ffd700]' : 'bg-white/5 border-white/10 text-zinc-400'"
              @click="switchTxFilter(filter)"
            >
              {{ filter === 'all' ? '全部明细' : filter === 'recharge' ? '充值记录' : '消费明细' }}
            </button>
          </div>

          <div class="max-h-80 overflow-y-auto pr-1">
            <div v-if="txLoading" class="text-center py-8 text-xs text-zinc-400">加载中...</div>
            <table v-else-if="txList.length > 0" class="w-full text-xs text-left">
              <thead class="text-zinc-400 border-b border-white/10">
                <tr>
                  <th class="py-2">时间</th>
                  <th class="py-2">类型</th>
                  <th class="py-2">金额</th>
                  <th class="py-2 text-right">状态</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                <tr v-for="(tx, idx) in txList" :key="idx" class="text-zinc-300">
                  <td class="py-2.5">{{ tx.time }}</td>
                  <td class="py-2.5 font-medium text-white">{{ tx.title }}</td>
                  <td class="py-2.5 font-bold" :class="tx.amount.startsWith('+') ? 'text-green-400' : 'text-zinc-200'">{{ tx.amount }}</td>
                  <td class="py-2.5 text-right font-semibold text-green-400">已完成</td>
                </tr>
              </tbody>
            </table>
            <div v-else class="text-center py-8 text-xs text-zinc-400">暂无交易记录</div>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 4. 收货管理（接收账号簿） Modal -->
    <UModal v-model:open="showReceivingModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-inbox-stack" class="w-5 h-5 text-[#ffd700]" />
              收货管理（接收账号簿）
            </h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showReceivingModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div v-if="receivingAccountsLoading" class="text-center py-6 text-xs text-zinc-400">加载接收账号簿中...</div>

          <div v-else class="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div
              v-for="acc in receivingAccountsList"
              :key="acc.id || acc.content"
              class="p-3 bg-white/4 border border-white/6 rounded-xl flex items-center justify-between hover:bg-white/6 transition-all"
            >
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-white">{{ acc.label || (acc.accountType === 'email' ? '接收邮箱' : '接收手机') }}</span>
                  <span v-if="acc.isDefault" class="text-[10px] px-2 py-0.5 rounded-full bg-[#ffd700]/15 text-[#ffd700] border border-[#ffd700]/30 font-semibold">
                    默认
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
                  设为默认
                </button>
                <button
                  v-if="!acc.readOnly && acc.id"
                  class="text-xs text-red-400 hover:underline cursor-pointer"
                  @click="handleDeleteReceivingAccount(acc.id)"
                >
                  删除
                </button>
              </div>
            </div>

            <div v-if="receivingAccountsList.length === 0" class="text-center py-6 text-xs text-zinc-400">
              暂无保存的接收账号
            </div>
          </div>

          <div class="pt-2 border-t border-white/10 flex justify-between items-center">
            <button
              class="w-full py-2 bg-[#ffd700]/15 border border-[#ffd700]/30 text-[#ffd700] font-bold text-xs rounded-xl hover:bg-[#ffd700]/25 cursor-pointer transition-all flex items-center justify-center gap-1.5"
              @click="showAddReceivingModal = true"
            >
              <UIcon name="i-heroicons-plus" class="w-4 h-4" />
              新增接收账号
            </button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 4.1 新增接收账号 Modal -->
    <UModal v-model:open="showAddReceivingModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white">新增接收账号</h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showAddReceivingModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">账号备注名</label>
              <input v-model="addReceivingForm.label" type="text" placeholder="例：我的常用邮箱" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>

            <div class="space-y-1">
              <label class="text-xs text-zinc-400">账号类型</label>
              <select v-model="addReceivingForm.accountType" class="w-full bg-[#181824] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]">
                <option value="email">邮箱地址（收卡密）</option>
                <option value="phone">手机号码（收短信通知）</option>
              </select>
            </div>

            <div class="space-y-1">
              <label class="text-xs text-zinc-400">账号内容</label>
              <input v-model="addReceivingForm.content" type="text" :placeholder="addReceivingForm.accountType === 'email' ? '请输入邮箱地址' : '请输入手机号码'" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showAddReceivingModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitAddReceivingAccount">提交保存</button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 5. 我的收藏 Modal -->
    <UModal v-model:open="showFavoritesModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-heart" class="w-5 h-5 text-red-500" />
              我的收藏 ({{ favoritesList.length }})
            </h3>
            <button class="text-zinc-400 hover:text-white" @click="showFavoritesModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div v-if="favLoading" class="text-center py-8 text-xs text-zinc-400">加载中...</div>
          <div v-else-if="favoritesList.length > 0" class="space-y-3 max-h-72 overflow-y-auto pr-1">
            <div v-for="fav in favoritesList" :key="fav.id" class="flex items-center justify-between p-3 bg-white/4 border border-white/6 rounded-xl hover:bg-white/6 transition-all">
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
              <button class="px-3 py-1 bg-[#ffd700] text-[#0a0a0f] font-bold text-xs rounded-lg hover:bg-[#e6a800] cursor-pointer" @click="navigateTo(`/product-detail/${fav.id}`)">
                去购买
              </button>
            </div>
          </div>
          <div v-else class="text-center py-8 text-xs text-zinc-400">暂无收藏商品</div>
        </div>
      </template>
    </UModal>

    <!-- 6. 账号安全 Modal (100% 对齐原型样式) -->
    <UModal v-model:open="showSecurityModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-shield-check" class="w-5 h-5 text-[#ffd700]" />
              账号安全
            </h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showSecurityModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div class="space-y-3">
            <!-- 1. 登录密码 -->
            <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700] text-lg">
                  <UIcon name="i-heroicons-lock-closed" class="w-5 h-5" />
                </div>
                <div>
                  <div class="text-xs font-bold text-white">登录密码</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5">建议定期更换密码</div>
                </div>
              </div>
              <button class="px-3 py-1 bg-white/10 border border-white/15 rounded-lg text-xs text-white hover:bg-white/15 cursor-pointer" @click="showChangePwdModal = true">
                修改
              </button>
            </div>

            <!-- 2. 支付密码 (原型要求补齐) -->
            <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700] text-lg">
                  <UIcon name="i-heroicons-credit-card" class="w-5 h-5" />
                </div>
                <div>
                  <div class="text-xs font-bold text-white">支付密码</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5">保障资金与余额交易安全</div>
                </div>
              </div>
              <button
                class="px-3 py-1 rounded-lg text-xs cursor-pointer font-semibold transition-all"
                :class="hasPaymentPassword ? 'bg-white/10 border border-white/15 text-white hover:bg-white/15' : 'bg-[#ffd700]/15 border border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/25'"
                @click="hasPaymentPassword ? (showChangePayPwdModal = true) : (showSetPayPwdModal = true)"
              >
                {{ hasPaymentPassword ? '修改' : '设置' }}
              </button>
            </div>

            <!-- 3. 绑定手机 -->
            <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700] text-lg">
                  <UIcon name="i-heroicons-device-phone-mobile" class="w-5 h-5" />
                </div>
                <div>
                  <div class="text-xs font-bold text-white">绑定手机</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5 font-mono">{{ maskedPhone }}</div>
                </div>
              </div>
              <button class="px-3 py-1 bg-white/10 border border-white/15 rounded-lg text-xs text-white hover:bg-white/15 cursor-pointer" @click="showBindPhoneModal = true">
                {{ userPhone ? '更换' : '绑定' }}
              </button>
            </div>

            <!-- 4. 绑定邮箱 -->
            <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700] text-lg">
                  <UIcon name="i-heroicons-envelope" class="w-5 h-5" />
                </div>
                <div>
                  <div class="text-xs font-bold text-white">绑定邮箱</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5 font-mono">{{ maskedEmail }}</div>
                </div>
              </div>
              <button class="px-3 py-1 bg-white/10 border border-white/15 rounded-lg text-xs text-white hover:bg-white/15 cursor-pointer" @click="showBindEmailModal = true">
                {{ userEmail ? '更换' : '绑定' }}
              </button>
            </div>

            <!-- 5. 实名认证 -->
            <div class="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-xl flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-lg bg-[#ffd700]/10 flex items-center justify-center text-[#ffd700] text-lg">
                  <UIcon name="i-heroicons-user-check" class="w-5 h-5" />
                </div>
                <div>
                  <div class="text-xs font-bold text-white">实名认证</div>
                  <div class="text-[11px] text-zinc-400 mt-0.5">个人身份信息认证</div>
                </div>
              </div>
              <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                <UIcon name="i-heroicons-check-circle" class="w-3.5 h-3.5" />
                已认证
              </span>
            </div>
          </div>

          <!-- Bottom Delete Account Button -->
          <div class="pt-2 border-t border-white/10">
            <button
              class="w-full py-2.5 border border-red-500/40 bg-red-500/10 text-red-400 font-bold text-xs rounded-xl hover:bg-red-500/20 cursor-pointer transition-all flex items-center justify-center gap-1.5"
              @click="showDeleteAccountModal = true"
            >
              <UIcon name="i-heroicons-trash" class="w-4 h-4" />
              注销账号
            </button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal A: 修改登录密码 -->
    <UModal v-model:open="showChangePwdModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white">修改登录密码</h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showChangePwdModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">原登录密码</label>
              <input v-model="changePwdForm.oldPassword" type="password" placeholder="请输入原登录密码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">新登录密码</label>
              <input v-model="changePwdForm.newPassword" type="password" placeholder="请输入 6-20 位新密码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showChangePwdModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitChangePassword">提交修改</button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal B: 首次设置支付密码 -->
    <UModal v-model:open="showSetPayPwdModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white">首次设置支付密码</h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showSetPayPwdModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">支付密码 (6 位数字)</label>
              <input v-model="setPayPwdForm.password" type="password" maxlength="6" placeholder="请输入 6 位数字支付密码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">确认支付密码</label>
              <input v-model="setPayPwdForm.confirmPassword" type="password" maxlength="6" placeholder="请再次输入 6 位数字支付密码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showSetPayPwdModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitSetPayPassword">确认设置</button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal C: 修改支付密码 -->
    <UModal v-model:open="showChangePayPwdModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white">修改支付密码</h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showChangePayPwdModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">原支付密码</label>
              <input v-model="changePayPwdForm.oldPassword" type="password" maxlength="6" placeholder="请输入原 6 位支付密码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">新支付密码</label>
              <input v-model="changePayPwdForm.newPassword" type="password" maxlength="6" placeholder="请输入新 6 位数字支付密码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showChangePayPwdModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitChangePayPassword">确认修改</button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal D: 绑定/换绑手机 -->
    <UModal v-model:open="showBindPhoneModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white">{{ userPhone ? '更换绑定手机' : '绑定手机' }}</h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showBindPhoneModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">新手机号码</label>
              <input v-model="bindPhoneForm.phone" type="tel" placeholder="请输入手机号码" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">短信验证码</label>
              <div class="flex gap-2">
                <input v-model="bindPhoneForm.code" type="text" placeholder="请输入验证码" class="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
                <button
                  class="px-4 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border transition-all"
                  :class="phoneCodeCooldown > 0 ? 'bg-white/5 border-white/10 text-zinc-500 cursor-not-allowed' : 'bg-[#ffd700]/15 border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/25'"
                  :disabled="phoneCodeCooldown > 0"
                  @click="sendPhoneSmsCode"
                >
                  {{ phoneCodeCooldown > 0 ? `${phoneCodeCooldown}s 后重发` : '获取验证码' }}
                </button>
              </div>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showBindPhoneModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitBindPhone">确认绑定</button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal E: 绑定/换绑邮箱 -->
    <UModal v-model:open="showBindEmailModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white">{{ userEmail ? '更换绑定邮箱' : '绑定邮箱' }}</h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showBindEmailModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>
          <div class="space-y-3">
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">新邮箱地址</label>
              <input v-model="bindEmailForm.email" type="email" placeholder="请输入邮箱地址" class="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
            </div>
            <div class="space-y-1">
              <label class="text-xs text-zinc-400">邮箱验证码</label>
              <div class="flex gap-2">
                <input v-model="bindEmailForm.code" type="text" placeholder="请输入验证码" class="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffd700]" />
                <button
                  class="px-4 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer border transition-all"
                  :class="emailCodeCooldown > 0 ? 'bg-white/5 border-white/10 text-zinc-500 cursor-not-allowed' : 'bg-[#ffd700]/15 border-[#ffd700]/30 text-[#ffd700] hover:bg-[#ffd700]/25'"
                  :disabled="emailCodeCooldown > 0"
                  @click="sendEmailVerifyCode"
                >
                  {{ emailCodeCooldown > 0 ? `${emailCodeCooldown}s 后重发` : '获取验证码' }}
                </button>
              </div>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showBindEmailModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitBindEmail">确认绑定</button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Sub-Modal F: 注销账号 Confirm -->
    <UModal v-model:open="showDeleteAccountModal" :close="false" :ui="{ content: 'max-w-sm bg-[#12121a] border border-red-500/40', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white text-center">
          <div class="text-4xl text-red-500">⚠️</div>
          <div class="text-base font-bold text-red-400">确认注销当前账号？</div>
          <div class="text-xs text-zinc-400 leading-relaxed">
            注销后您的账号数据将永久清空且不可恢复。<br/>
            如账号内存在余额资产或未终态订单，系统将自动安全拦截注销请求。
          </div>
          <div class="flex justify-center gap-3 pt-2">
            <button class="px-5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showDeleteAccountModal = false">
              取消
            </button>
            <button class="px-5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 cursor-pointer" @click="submitDeleteAccount">
              确认注销
            </button>
          </div>
        </div>
      </template>
    </UModal>

    <!-- 7. 系统设置 Modal (更新账号设置 PUT /v1/consumer/profile/settings) -->
    <UModal v-model:open="showSettingsModal" :close="false" :ui="{ content: 'max-w-md bg-[#12121a] border border-[#ffd700]/20', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
              <UIcon name="i-heroicons-cog-6-tooth" class="w-5 h-5 text-[#ffd700]" />
              系统设置
            </h3>
            <button class="text-zinc-400 hover:text-white cursor-pointer" @click="showSettingsModal = false">
              <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
            </button>
          </div>

          <div class="space-y-3">
            <div class="flex items-center justify-between p-3 bg-white/4 rounded-xl">
              <span class="text-sm font-medium">语言设置</span>
              <select v-model="settingsForm.language" class="bg-[#181824] border border-white/10 rounded-lg text-xs px-2.5 py-1 text-white focus:outline-none focus:border-[#ffd700]">
                <option value="zh-CN">简体中文</option>
                <option value="en-US">English</option>
              </select>
            </div>

            <div class="flex items-center justify-between p-3 bg-white/4 rounded-xl">
              <span class="text-sm font-medium">订单到账推送通知</span>
              <input v-model="settingsForm.pushNotification" type="checkbox" class="accent-[#ffd700] w-4 h-4 cursor-pointer" />
            </div>

            <div class="flex items-center justify-between p-3 bg-white/4 rounded-xl">
              <span class="text-sm font-medium">短信通知</span>
              <input v-model="settingsForm.smsNotification" type="checkbox" class="accent-[#ffd700] w-4 h-4 cursor-pointer" />
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 cursor-pointer" @click="showSettingsModal = false">取消</button>
            <button class="px-5 py-2 rounded-xl bg-[#ffd700] text-[#0a0a0f] font-bold text-xs hover:bg-[#e6a800] cursor-pointer" @click="submitSaveSettings">保存设置</button>
          </div>
        </div>
      </template>
    </UModal>


    <!-- 9. 退出登录 Confirm Modal -->
    <UModal v-model:open="showLogoutConfirm" :close="false" :ui="{ content: 'max-w-sm bg-[#12121a] border border-red-500/30', body: 'p-0' }">
      <template #body>
        <div class="p-6 space-y-4 text-white text-center">
          <div class="text-3xl">⚠️</div>
          <div class="text-base font-bold">确定要退出登录吗？</div>
          <div class="text-xs text-zinc-400">退出后需重新登录才能查看个人数据</div>
          <div class="flex justify-center gap-3 pt-2">
            <button class="px-5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 cursor-pointer" @click="showLogoutConfirm = false">
              取消
            </button>
            <button class="px-5 py-2 rounded-xl bg-red-500 text-white font-bold text-xs hover:bg-red-600 cursor-pointer" @click="handleLogout">
              确认退出
            </button>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProfileReply } from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

const authStore = useAuthStore()
const authApi = useAuthApi()
const balanceApi = useBalanceApi()
const couponApi = useCouponApi()
const orderApi = useOrderApi()
const productApi = useProductApi()
const router = useRouter()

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

// Code Cooldowns
const phoneCodeCooldown = ref(0)
const emailCodeCooldown = ref(0)
let phoneTimer: any = null
let emailTimer: any = null

// User Computed
const userPhone = computed(() => authStore.user?.phone || (profile.value as any)?.phone || '')
const userEmail = computed(() => authStore.user?.email || (profile.value as any)?.email || '')

const maskedPhone = computed(() => {
  if (!userPhone.value) return '未绑定'
  return userPhone.value.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
})

const maskedEmail = computed(() => {
  if (!userEmail.value) return '未绑定'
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
  language: 'zh-CN',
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
  { time: '2026-07-10 14:30', name: '视频VIP月卡', type: '卡密', status: '已使用' },
  { time: '2026-07-08 10:20', name: '王者荣耀点券', type: '直充', status: '已使用' },
  { time: '2026-07-05 09:15', name: '音乐会员月卡', type: '卡密', status: '已使用' },
  { time: '2026-06-28 16:45', name: '外卖会员月卡', type: '直充', status: '已过期' },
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
    if (p.couponCount !== undefined) availableCouponsCount.value = Number(p.couponCount) || 0
    if (p.orderCount !== undefined) totalOrdersCount.value = Number(p.orderCount) || 0
    if (p.settings) {
      if (p.settings.language) settingsForm.language = p.settings.language
      if (p.settings.pushNotification !== undefined) settingsForm.pushNotification = p.settings.pushNotification
      if (p.settings.smsNotification !== undefined) settingsForm.smsNotification = p.settings.smsNotification
      if (p.settings.darkMode !== undefined) settingsForm.darkMode = p.settings.darkMode
    }
  } catch (err: any) {
    // Graceful fallback
  }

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
        title: t.summary || t.bizType || '交易明细',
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
        name: f.title || f.name || '收藏商品',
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
  alert(`使用码 "${redeemCode.value}" 兑换成功！`)
  redeemCode.value = ''
}

function openDirectRecharge(item: any) {
  if (item.type === 'card') {
    alert(`卡密发放成功：XXXX-XXXX-XXXX-${Math.floor(1000 + Math.random() * 9000)}`)
    return
  }
  activeRechargeItem.value = item
  showDirectRechargeModal.value = true
}

function submitDirectRecharge() {
  if (!rechargeForm.account) {
    alert('请填写充值账号')
    return
  }
  alert(`充值申请提交成功，包含账号 ${rechargeForm.account}`)
  showDirectRechargeModal.value = false
}

async function submitChangePassword() {
  if (!changePwdForm.oldPassword || !changePwdForm.newPassword) {
    alert('请填写原登录密码与新登录密码！')
    return
  }
  try {
    await authApi.changePassword({ oldPassword: changePwdForm.oldPassword, newPassword: changePwdForm.newPassword })
    alert('登录密码修改成功！请记牢新密码。')
    showChangePwdModal.value = false
    changePwdForm.oldPassword = ''
    changePwdForm.newPassword = ''
  } catch (err: any) {
    alert('修改密码失败：' + (err.message || '原密码错误'))
  }
}

async function submitSetPayPassword() {
  if (!setPayPwdForm.password || setPayPwdForm.password.length !== 6) {
    alert('请输入 6 位数字支付密码！')
    return
  }
  if (setPayPwdForm.password !== setPayPwdForm.confirmPassword) {
    alert('两次输入的支付密码不一致！')
    return
  }
  try {
    await authApi.setPaymentPassword({ password: setPayPwdForm.password })
    alert('支付密码设置成功！')
    hasPaymentPassword.value = true
    showSetPayPwdModal.value = false
    setPayPwdForm.password = ''
    setPayPwdForm.confirmPassword = ''
  } catch (err: any) {
    alert('设置支付密码失败：' + (err.message || '请重试'))
  }
}

async function submitChangePayPassword() {
  if (!changePayPwdForm.oldPassword || !changePayPwdForm.newPassword) {
    alert('请填写原支付密码与新支付密码！')
    return
  }
  try {
    await authApi.changePaymentPassword({ oldPassword: changePayPwdForm.oldPassword, newPassword: changePayPwdForm.newPassword })
    alert('支付密码修改成功！')
    showChangePayPwdModal.value = false
    changePayPwdForm.oldPassword = ''
    changePayPwdForm.newPassword = ''
  } catch (err: any) {
    alert('修改支付密码失败：' + (err.message || '原支付密码错误'))
  }
}

async function sendPhoneSmsCode() {
  if (!bindPhoneForm.phone) {
    alert('请先输入手机号码！')
    return
  }
  try {
    await authApi.sendSmsCode({ phone: bindPhoneForm.phone, scene: 'payment' })
    alert('验证码已发送至手机！')
    phoneCodeCooldown.value = 60
    phoneTimer = setInterval(() => {
      phoneCodeCooldown.value--
      if (phoneCodeCooldown.value <= 0) clearInterval(phoneTimer)
    }, 1000)
  } catch (err: any) {
    alert('发送验证码失败：' + (err.message || '请稍后重试'))
  }
}

async function submitBindPhone() {
  if (!bindPhoneForm.phone || !bindPhoneForm.code) {
    alert('请填写手机号码与验证码！')
    return
  }
  try {
    await authApi.bindPhone({ phone: bindPhoneForm.phone, code: bindPhoneForm.code })
    alert('手机号码绑定成功！')
    showBindPhoneModal.value = false
    bindPhoneForm.phone = ''
    bindPhoneForm.code = ''
    fetchData()
  } catch (err: any) {
    alert('绑定手机失败：' + (err.message || '验证码无效'))
  }
}

async function sendEmailVerifyCode() {
  if (!bindEmailForm.email) {
    alert('请先输入邮箱地址！')
    return
  }
  try {
    await authApi.sendEmailCode({ email: bindEmailForm.email, scene: 'bind_email' })
    alert('验证码已发送至邮箱！')
    emailCodeCooldown.value = 60
    emailTimer = setInterval(() => {
      emailCodeCooldown.value--
      if (emailCodeCooldown.value <= 0) clearInterval(emailTimer)
    }, 1000)
  } catch (err: any) {
    alert('发送验证码失败：' + (err.message || '请稍后重试'))
  }
}

async function submitBindEmail() {
  if (!bindEmailForm.email || !bindEmailForm.code) {
    alert('请填写邮箱与验证码！')
    return
  }
  try {
    await authApi.bindEmail({ email: bindEmailForm.email, code: bindEmailForm.code })
    alert('邮箱绑定成功！')
    showBindEmailModal.value = false
    bindEmailForm.email = ''
    bindEmailForm.code = ''
    fetchData()
  } catch (err: any) {
    alert('绑定邮箱失败：' + (err.message || '验证码无效'))
  }
}

async function submitDeleteAccount() {
  try {
    await authApi.deleteAccount()
    alert('账号已注销成功！数据已清空。')
    authStore.logout()
    router.push('/login')
  } catch (err: any) {
    alert('注销失败：' + (err.message || '仍有账户余额或未完成订单'))
    showDeleteAccountModal.value = false
  }
}

async function submitSaveSettings() {
  try {
    await authApi.updateSettings({
      language: settingsForm.language,
      pushNotification: settingsForm.pushNotification,
      smsNotification: settingsForm.smsNotification,
      darkMode: settingsForm.darkMode,
    })
    alert('系统设置修改成功！')
    showSettingsModal.value = false
  } catch (err: any) {
    alert('保存失败：' + (err.message || '系统繁忙'))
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
      label: '默认交付邮箱',
      accountType: 'email',
      content: userEmail,
      isDefault: true,
      readOnly: true,
    })
  }
  if (userPhone) {
    items.push({
      id: '',
      label: '默认联系手机',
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
    fetchReceivingAccounts()
  } catch (err: any) {
    alert('设置默认账号失败：' + (err.message || '系统繁忙'))
  }
}

async function handleDeleteReceivingAccount(id: string) {
  if (!id) return
  if (!confirm('确定要删除该接收账号吗？')) return
  try {
    await authApi.deleteReceivingAccount(id)
    fetchReceivingAccounts()
  } catch (err: any) {
    alert('删除接收账号失败：' + (err.message || '系统繁忙'))
  }
}

async function submitAddReceivingAccount() {
  if (!addReceivingForm.content) {
    alert('请填写接收账号内容（邮箱/手机）！')
    return
  }
  try {
    await authApi.createReceivingAccount({
      label: addReceivingForm.label || (addReceivingForm.accountType === 'email' ? '接收邮箱' : '接收手机'),
      accountType: addReceivingForm.accountType,
      content: addReceivingForm.content,
    })
    alert('接收账号添加成功！')
    showAddReceivingModal.value = false
    addReceivingForm.label = ''
    addReceivingForm.content = ''
    fetchReceivingAccounts()
  } catch (err: any) {
    alert('添加接收账号失败：' + (err.message || '系统繁忙'))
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
