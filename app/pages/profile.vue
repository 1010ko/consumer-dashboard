<template>
  <div class="pb-10">
    <PageHeader title="个人中心" back="/" />

    <div class="max-w-300 mx-auto px-5 py-6">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Left Column: User Info & Balance -->
        <div class="lg:col-span-1 space-y-6">
          <!-- User Profile Card -->
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6">
            <div class="flex items-center gap-4 mb-4">
              <UAvatar
                :text="user.avatar"
                size="xl"
                class="w-20 h-20 text-3xl font-extrabold bg-linear-to-br from-[#ffd700] to-[#ffaa00] text-dark-800"
              />
              <div class="flex-1">
                <div class="text-xl font-bold text-white mb-2">{{ user.name }}</div>
                <UBadge color="primary" variant="subtle" class="text-xs font-bold">
                  👑 {{ user.level }}
                </UBadge>
              </div>
            </div>
            <div class="space-y-3 text-sm">
              <div class="flex items-center gap-2 text-zinc-400">
                <UIcon name="i-heroicons-envelope" class="w-4 h-4" />
                <span>{{ user.email }}</span>
              </div>
              <div class="flex items-center gap-2 text-zinc-400">
                <UIcon name="i-heroicons-phone" class="w-4 h-4" />
                <span>{{ user.phone }}</span>
              </div>
              <div class="flex items-center gap-2 text-zinc-400">
                <UIcon name="i-heroicons-calendar" class="w-4 h-4" />
                <span>注册于 2024-01-15</span>
              </div>
            </div>
            <div class="mt-4 pt-4 border-t border-white/6 flex gap-2">
              <UButton
                icon="i-heroicons-cog-6-tooth"
                color="neutral"
                variant="ghost"
                size="sm"
                class="flex-1 rounded-xl"
              >
                编辑资料
              </UButton>
              <UButton
                icon="i-heroicons-shield-check"
                color="neutral"
                variant="ghost"
                size="sm"
                class="flex-1 rounded-xl"
              >
                账号安全
              </UButton>
            </div>
          </div>

          <!-- Balance Card -->
          <div
            class="bg-linear-to-br from-dark-300 to-dark-400 border border-gold-400/15 rounded-2xl p-6 relative overflow-hidden"
          >
            <div
              class="absolute -top-[30%] -right-[20%] w-50 h-50 bg-[radial-gradient(circle,rgba(255,215,0,0.08),transparent_70%)]"
            />
            <div class="relative">
              <div class="text-xs text-zinc-400 mb-2">账户余额</div>
              <div class="text-5xl font-extrabold text-gold-400 mb-6">
                ¥{{ user.balance.toLocaleString() }}
              </div>
              <div class="grid grid-cols-2 gap-3 mb-4">
                <div class="bg-white/5 rounded-xl p-3">
                  <div class="text-xs text-zinc-400 mb-1">累计充值</div>
                  <div class="text-lg font-bold text-white">¥128,000</div>
                </div>
                <div class="bg-white/5 rounded-xl p-3">
                  <div class="text-xs text-zinc-400 mb-1">累计消费</div>
                  <div class="text-lg font-bold text-white">¥73,637</div>
                </div>
              </div>
              <UButton color="primary" block size="lg" class="rounded-xl font-bold">
                <UIcon name="i-heroicons-plus-circle" class="w-5 h-5" />
                立即充值
              </UButton>
            </div>
          </div>
        </div>

        <!-- Right Column: Orders & Features -->
        <div class="lg:col-span-2 space-y-6">
          <!-- Order Stats -->
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6">
            <div class="flex justify-between items-center mb-5">
              <div class="text-lg font-bold text-white">📦 我的订单</div>
              <NuxtLink to="/orders" class="text-sm text-gold-400 no-underline hover:text-gold-300 transition-colors">
                查看全部 ›
              </NuxtLink>
            </div>
            <div class="grid grid-cols-4 gap-4 mb-6">
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all relative hover:bg-gold-400/8 group"
                @click="navigateTo('/orders')"
              >
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">17</div>
                <div class="text-sm text-zinc-400">全部订单</div>
              </div>
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all relative hover:bg-gold-400/8 group"
                @click="navigateTo('/orders')"
              >
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">2</div>
                <div class="text-sm text-zinc-400">待付款</div>
              </div>
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all relative hover:bg-gold-400/8 group"
                @click="navigateTo('/orders')"
              >
                <span class="absolute top-3 right-3 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">3</div>
                <div class="text-sm text-zinc-400">进行中</div>
              </div>
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all relative hover:bg-gold-400/8 group"
                @click="navigateTo('/orders')"
              >
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">12</div>
                <div class="text-sm text-zinc-400">已完成</div>
              </div>
            </div>

            <!-- Recent Orders -->
            <div class="space-y-3">
              <div class="text-sm font-semibold text-zinc-400 mb-3">最近订单</div>
              <div
                v-for="order in recentOrders"
                :key="order.id"
                class="flex items-center gap-4 p-4 bg-white/[0.02] hover:bg-white/[0.04] rounded-xl cursor-pointer transition-all group"
                @click="navigateTo(`/order-detail/${order.id}`)"
              >
                <div class="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-2xl shrink-0">
                  {{ order.icon }}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-semibold text-white mb-1 truncate group-hover:text-gold-400 transition-colors">
                    {{ order.title }}
                  </div>
                  <div class="text-xs text-zinc-500">{{ order.date }}</div>
                </div>
                <div class="text-right">
                  <div class="text-sm font-bold text-gold-400 mb-1">¥{{ order.amount }}</div>
                  <UBadge :color="order.statusColor" variant="subtle" size="xs">
                    {{ order.status }}
                  </UBadge>
                </div>
              </div>
            </div>
          </div>

          <!-- Quick Actions Grid -->
          <div class="grid grid-cols-2 gap-4">
            <!-- Coupons -->
            <NuxtLink
              to="/coupons"
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all no-underline hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-gold-400/10 flex items-center justify-center text-xl">
                  🎫
                </div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">
                  我的优惠券
                </div>
              </div>
              <div class="text-sm text-zinc-400">5 张可用</div>
            </NuxtLink>

            <!-- Customer Service -->
            <NuxtLink
              to="/customer-service"
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all no-underline hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-xl">
                  💬
                </div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">
                  在线客服
                </div>
              </div>
              <div class="text-sm text-zinc-400">7×24 小时服务</div>
            </NuxtLink>

            <!-- Favorites -->
            <div
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center text-xl">
                  ❤️
                </div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">
                  我的收藏
                </div>
              </div>
              <div class="text-sm text-zinc-400">12 件商品</div>
            </div>

            <!-- Address Book -->
            <div
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-xl">
                  📍
                </div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">
                  收货地址
                </div>
              </div>
              <div class="text-sm text-zinc-400">3 个地址</div>
            </div>
          </div>

          <!-- Account Settings -->
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6">
            <div class="text-base font-semibold text-white mb-4">⚙️ 账号设置</div>
            <div class="grid grid-cols-2 gap-3">
              <div class="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.03] cursor-pointer transition-all">
                <UIcon name="i-heroicons-lock-closed" class="w-5 h-5 text-zinc-400" />
                <span class="text-sm text-zinc-300">修改密码</span>
              </div>
              <div class="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.03] cursor-pointer transition-all">
                <UIcon name="i-heroicons-bell" class="w-5 h-5 text-zinc-400" />
                <span class="text-sm text-zinc-300">消息通知</span>
              </div>
              <div class="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.03] cursor-pointer transition-all">
                <UIcon name="i-heroicons-globe-alt" class="w-5 h-5 text-zinc-400" />
                <span class="text-sm text-zinc-300">语言设置</span>
              </div>
              <div class="flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.03] cursor-pointer transition-all">
                <UIcon name="i-heroicons-question-mark-circle" class="w-5 h-5 text-zinc-400" />
                <span class="text-sm text-zinc-300">帮助中心</span>
              </div>
            </div>
          </div>

          <!-- Logout Button -->
          <UButton
            variant="outline"
            color="error"
            block
            size="xl"
            class="rounded-2xl font-semibold"
          >
            <UIcon name="i-heroicons-arrow-right-on-rectangle" class="w-5 h-5" />
            退出登录
          </UButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { user } = useMockData()

const recentOrders = [
  {
    id: '1',
    icon: '🎮',
    title: 'Steam 充值卡 $50',
    date: '2025-06-05 14:30',
    amount: '358.00',
    status: '已完成',
    statusColor: 'success'
  },
  {
    id: '2',
    icon: '📱',
    title: 'iTunes Gift Card $25',
    date: '2025-06-04 09:15',
    amount: '179.00',
    status: '已发货',
    statusColor: 'primary'
  },
  {
    id: '3',
    icon: '🎵',
    title: 'Spotify Premium 3个月',
    date: '2025-06-03 16:42',
    amount: '89.00',
    status: '待付款',
    statusColor: 'warning'
  }
]
</script>
