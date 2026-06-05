<template>
  <div
    :class="[
      'min-h-screen flex items-center justify-center p-5 relative overflow-hidden bg-gradient-to-b from-dark-800',
      success ? 'to-emerald-950/20' : 'to-red-950/20'
    ]"
  >
    <!-- Decorative blob -->
    <div
      :class="[
        'absolute w-[500px] h-[500px] rounded-full -top-[200px] -right-[200px]',
        success
          ? 'bg-[radial-gradient(circle,rgba(16,185,129,0.08),transparent_70%)]'
          : 'bg-[radial-gradient(circle,rgba(255,68,68,0.08),transparent_70%)]'
      ]"
    />

    <div class="w-full max-w-[480px] relative z-[1]">
      <!-- ===== Success ===== -->
      <div v-if="success" class="text-center">
        <div
          class="w-[140px] h-[140px] rounded-full bg-emerald-500/20 border-3 border-emerald-500/40 text-emerald-500 text-6xl font-black mx-auto mb-6 flex items-center justify-center"
        >
          ✓
        </div>

        <h1 class="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 mb-2">
          支付成功！🎉
        </h1>
        <p class="text-[15px] text-gray-400 mb-5">您的订单已确认，感谢您的购买</p>

        <div class="inline-block px-5 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-sm text-emerald-500 mb-6">
          📦 电子商品即时交付，几分钟内自动发送
        </div>

        <!-- Order card -->
        <div class="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 text-left mb-6">
          <div class="flex justify-between items-center pb-4 border-b border-white/[0.06] mb-3 text-[15px] font-bold text-white">
            <span>📋 订单详情</span>
            <UBadge color="success" variant="subtle" class="rounded-full">✓ 已支付</UBadge>
          </div>

          <div class="flex justify-between py-1.5 text-[13px] text-gray-500">
            <span>订单号</span><span>ORD202604150088</span>
          </div>
          <div class="flex justify-between py-1.5 text-[13px] text-gray-500">
            <span>支付时间</span><span>2026-04-15 14:30:45</span>
          </div>
          <div class="flex justify-between py-1.5 text-[13px] text-gray-500">
            <span>支付方式</span><span>支付宝</span>
          </div>
          <div class="flex justify-between py-1.5 text-[13px] text-gray-500">
            <span>交易号</span><span class="text-emerald-500 font-mono">2026041522001430</span>
          </div>

          <!-- Products -->
          <div class="mt-3 pt-3 border-t border-white/[0.06]">
            <div class="flex justify-between py-1.5 text-[13px] text-gray-300">
              <span>🎮 MLBB Diamonds 500 × 2</span><span>$19.98</span>
            </div>
            <div class="flex justify-between py-1.5 text-[13px] text-gray-300">
              <span>🎮 PUBG Mobile 60 UC × 1</span><span>$7.99</span>
            </div>
          </div>

          <!-- Total -->
          <div class="flex justify-between items-center pt-3 mt-3 border-t border-gold-500/20 text-sm text-gray-500">
            <span>实付金额</span>
            <span class="text-xl font-extrabold text-gold-400">$42.94</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5 mb-5">
          <UButton to="/order-detail/ORD202604150088" block color="warning" variant="solid" size="lg">
            📋 查看订单详情
          </UButton>
          <UButton to="/products" block color="neutral" variant="subtle" size="lg">
            🛒 继续购物
          </UButton>
          <UButton to="/" block color="neutral" variant="subtle" size="lg">
            🏠 返回首页
          </UButton>
        </div>

        <p class="text-xs text-gray-600">已发送确认邮件至 zhang***@example.com</p>
      </div>

      <!-- ===== Failure ===== -->
      <div v-else class="text-center">
        <div
          class="w-[140px] h-[140px] rounded-full bg-red-500/20 border-3 border-red-500/40 text-red-500 text-6xl font-black mx-auto mb-6 flex items-center justify-center"
        >
          ✕
        </div>

        <h1 class="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-red-500 to-red-400 mb-2">
          支付未完成
        </h1>
        <p class="text-[15px] text-gray-400 mb-5">很抱歉，您的支付遇到问题</p>

        <div class="inline-block px-5 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-sm text-amber-500 mb-6">
          ⏱️ 支付超时，请重新尝试
        </div>

        <!-- Solution notice -->
        <div class="bg-amber-500/[0.08] border border-amber-500/20 border-l-4 border-l-amber-500 rounded-xl p-5 mb-6 text-left">
          <div class="text-sm font-bold text-amber-500 mb-2">💡 解决方案</div>
          <ol class="list-decimal pl-5 m-0">
            <li class="py-1 text-[13px] text-gray-300">确认支付账户余额充足</li>
            <li class="py-1 text-[13px] text-gray-300">检查网络连接是否正常</li>
            <li class="py-1 text-[13px] text-gray-300">重新发起支付或更换支付方式</li>
          </ol>
        </div>

        <!-- Actions -->
        <div class="flex flex-col gap-2.5 mb-5">
          <UButton block color="warning" variant="solid" size="lg" @click="navigateTo('/payment-processing')">
            🔄 重新支付
          </UButton>
          <UButton block color="neutral" variant="subtle" size="lg" @click="navigateTo('/order-confirm')">
            💳 更换支付方式
          </UButton>
          <UButton block color="error" variant="subtle" size="lg" @click="navigateTo('/orders')">
            🗑️ 取消订单
          </UButton>
        </div>

        <div class="text-xs text-gray-600">
          <p class="my-1">如需帮助: support@fulomax.com</p>
          <p class="my-1">在线客服: 9:00-22:00</p>
        </div>
      </div>

      <div class="text-center mt-8 text-xs text-gray-700">🔒 SSL加密传输 · 资金安全保障</div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })
const route = useRoute()
const success = computed(() => route.query.status !== 'fail')
</script>
