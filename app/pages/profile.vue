<template>
  <div class="pb-10">
    <PageHeader title="个人中心" back="/" />

    <!-- Loading skeleton -->
    <div v-if="loading" class="max-w-300 mx-auto px-5 py-6 animate-pulse">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-1 space-y-6">
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6 h-52" />
        </div>
        <div class="lg:col-span-2 space-y-6">
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6 h-52" />
        </div>
      </div>
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="max-w-300 mx-auto px-5 py-12 text-center">
      <div class="text-4xl mb-4">⚠️</div>
      <div class="text-zinc-400 text-sm mb-4">{{ error }}</div>
      <UButton color="primary" size="sm" @click="fetchProfile">重新加载</UButton>
    </div>

    <div v-else-if="profile" class="max-w-300 mx-auto px-5 py-6">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Left Column -->
        <div class="lg:col-span-1 space-y-6">
          <!-- User Profile Card -->
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6">
            <div class="flex items-center gap-4 mb-4">
              <div
                class="w-16 h-16 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ffaa00] flex items-center justify-center text-2xl font-extrabold text-dark-800 shrink-0"
              >
                {{ profile.avatarInitial || profile.nickname?.charAt(0) || '?' }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-xl font-bold text-white mb-2 truncate">{{ profile.nickname }}</div>
                <UBadge color="primary" variant="subtle" class="text-xs font-bold">
                  {{ profile.memberLevelIcon }} {{ profile.memberLevel }}
                </UBadge>
              </div>
            </div>

            <div class="space-y-3 text-sm">
              <div v-if="authStore.user?.email" class="flex items-center gap-2 text-zinc-400">
                <UIcon name="i-heroicons-envelope" class="w-4 h-4 shrink-0" />
                <span class="truncate">{{ authStore.user.email }}</span>
              </div>
              <div v-if="authStore.user?.phone" class="flex items-center gap-2 text-zinc-400">
                <UIcon name="i-heroicons-phone" class="w-4 h-4 shrink-0" />
                <span>{{ authStore.user.phone }}</span>
              </div>
              <div v-if="authStore.user?.registeredAt" class="flex items-center gap-2 text-zinc-400">
                <UIcon name="i-heroicons-calendar" class="w-4 h-4 shrink-0" />
                <span>注册于 {{ formatDate(authStore.user.registeredAt) }}</span>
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

          <!-- Quick Stats Card -->
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6">
            <div class="text-sm font-semibold text-zinc-400 mb-4">账户概览</div>
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <span class="text-sm text-zinc-400">可用优惠券</span>
                <span class="text-sm font-bold text-gold-400">{{ profile.couponCount }} 张</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm text-zinc-400">累计订单</span>
                <span class="text-sm font-bold text-white">{{ profile.orderCount }} 笔</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column -->
        <div class="lg:col-span-2 space-y-6">
          <!-- Order Stats -->
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6">
            <div class="flex justify-between items-center mb-5">
              <div class="text-lg font-bold text-white">📦 我的订单</div>
              <NuxtLink to="/orders" class="text-sm text-gold-400 no-underline hover:text-gold-300 transition-colors">
                查看全部 ›
              </NuxtLink>
            </div>
            <div class="grid grid-cols-3 gap-4">
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all hover:bg-gold-400/8 group"
                @click="navigateTo('/orders?tab=pending')"
              >
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">
                  {{ profile.orderStats?.pendingPayment ?? '-' }}
                </div>
                <div class="text-sm text-zinc-400">待付款</div>
              </div>
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all relative hover:bg-gold-400/8 group"
                @click="navigateTo('/orders?tab=inprogress')"
              >
                <span
                  v-if="Number(profile.orderStats?.inProgress) > 0"
                  class="absolute top-3 right-3 w-2 h-2 bg-red-500 rounded-full animate-pulse"
                />
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">
                  {{ profile.orderStats?.inProgress ?? '-' }}
                </div>
                <div class="text-sm text-zinc-400">进行中</div>
              </div>
              <div
                class="text-center p-4 rounded-xl cursor-pointer transition-all hover:bg-gold-400/8 group"
                @click="navigateTo('/orders?tab=completed')"
              >
                <div class="text-3xl font-extrabold text-white mb-2 group-hover:text-gold-400 transition-colors">
                  {{ profile.orderStats?.completed ?? '-' }}
                </div>
                <div class="text-sm text-zinc-400">已完成</div>
              </div>
            </div>
          </div>

          <!-- Quick Actions Grid -->
          <div class="grid grid-cols-2 gap-4">
            <NuxtLink
              to="/coupons"
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all no-underline hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-gold-400/10 flex items-center justify-center text-xl">🎫</div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">我的优惠券</div>
              </div>
              <div class="text-sm text-zinc-400">{{ profile.couponCount }} 张可用</div>
            </NuxtLink>

            <NuxtLink
              to="/customer-service"
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all no-underline hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-xl">💬</div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">在线客服</div>
              </div>
              <div class="text-sm text-zinc-400">7×24 小时服务</div>
            </NuxtLink>

            <div
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center text-xl">❤️</div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">我的收藏</div>
              </div>
              <div class="text-sm text-zinc-400">查看已收藏商品</div>
            </div>

            <div
              class="bg-white/3 border border-white/6 rounded-2xl p-6 cursor-pointer transition-all hover:bg-white/[0.04] hover:border-gold-400/30 group"
            >
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-xl">🎁</div>
                <div class="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">推荐返利</div>
              </div>
              <div class="text-sm text-zinc-400">邀请好友赚佣金</div>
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
            @click="handleLogout"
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
import type { ProfileReply } from '~/generated/api/consumer_bff.pb'

definePageMeta({ middleware: 'auth' })

const authStore = useAuthStore()
const authApi = useAuthApi()
const router = useRouter()

const profile = ref<ProfileReply | null>(null)
const loading = ref(true)
const error = ref('')

async function fetchProfile() {
  loading.value = true
  error.value = ''
  try {
    profile.value = await authApi.getProfile()
  } catch (err: any) {
    error.value = err.message || '加载失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-'
  return dateStr.slice(0, 10)
}

function handleLogout() {
  authStore.logout()
  router.push('/login')
}

onMounted(() => {
  fetchProfile()
  // 同步刷新 me 信息到 store（供 Header 头像用）
  if (authStore.token && !authStore.user) {
    authApi.getMe().then(me => authStore.setUser(me)).catch(() => {})
  }
})
</script>
