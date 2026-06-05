<template>
  <div class="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-5 relative overflow-hidden">
    <!-- Decorative glow orbs (replaced ::before / ::after) -->
    <div class="absolute -top-[100px] -right-[100px] w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(255,215,0,0.06),transparent_70%)]" />
    <div class="absolute -bottom-[80px] -left-[80px] w-[300px] h-[300px] rounded-full bg-[radial-gradient(circle,rgba(255,215,0,0.06),transparent_70%)]" />

    <div class="w-full max-w-[520px] relative z-[1]">
      <!-- ── Step Indicator ── -->
      <div class="flex items-center justify-center mb-10">
        <!-- Step 1 -->
        <div class="flex flex-col items-center gap-2">
          <div
            :class="[
              'w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all',
              step > 1
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : step === 1
                  ? 'bg-gold-400/20 border-gold-400 text-gold-400 shadow-[0_0_20px_rgba(255,215,0,0.3)]'
                  : 'bg-white/8 border-white/15 text-white/50',
            ]"
          >
            {{ step > 1 ? '✓' : '1' }}
          </div>
          <span :class="['text-xs', step === 1 ? 'text-gold-400' : 'text-white/50']">验证</span>
        </div>

        <div class="w-15 h-0.5 bg-white/10 mx-2 mb-6" />

        <!-- Step 2 -->
        <div class="flex flex-col items-center gap-2">
          <div
            :class="[
              'w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all',
              step > 2
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : step === 2
                  ? 'bg-gold-400/20 border-gold-400 text-gold-400 shadow-[0_0_20px_rgba(255,215,0,0.3)]'
                  : 'bg-white/8 border-white/15 text-white/50',
            ]"
          >
            {{ step > 2 ? '✓' : '2' }}
          </div>
          <span :class="['text-xs', step === 2 ? 'text-gold-400' : 'text-white/50']">处理</span>
        </div>

        <div class="w-15 h-0.5 bg-white/10 mx-2 mb-6" />

        <!-- Step 3 -->
        <div class="flex flex-col items-center gap-2">
          <div
            :class="[
              'w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all',
              step === 3
                ? 'bg-gold-400/20 border-gold-400 text-gold-400 shadow-[0_0_20px_rgba(255,215,0,0.3)]'
                : 'bg-white/8 border-white/15 text-white/50',
            ]"
          >
            3
          </div>
          <span :class="['text-xs', step === 3 ? 'text-gold-400' : 'text-white/50']">完成</span>
        </div>
      </div>

      <!-- ── Step 1 · Verify ── -->
      <div v-if="step === 1" class="text-center">
        <!-- Logo -->
        <div class="mb-8">
          <span class="text-[28px] font-black text-gold-400 block mb-2">FuloMax</span>
          <div class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-semibold">
            🔒 安全支付 · SSL加密
          </div>
        </div>

        <!-- Amount display -->
        <div class="bg-gold-400/12 border border-gold-400/20 rounded-2xl p-6 mb-8">
          <div class="text-[13px] text-zinc-400 mb-2">支付金额</div>
          <div class="text-[42px] font-black text-gold-400">
            <small class="text-xl">$</small>42.94
          </div>
        </div>

        <!-- Password section -->
        <div class="mb-6">
          <div class="text-sm text-white/60 mb-4">请输入支付密码</div>

          <div
            class="flex gap-2.5 justify-center mb-4 cursor-text"
            @click="($refs.pwdInput as HTMLInputElement)?.focus()"
          >
            <div
              v-for="i in 6"
              :key="i"
              :class="[
                'w-12 h-14 border rounded-xl flex items-center justify-center transition-all',
                password.length === i - 1
                  ? 'border-gold-400 bg-white/[0.03] shadow-[0_0_12px_rgba(255,215,0,0.2)]'
                  : password.length >= i
                    ? 'bg-gold-400/8 border-gold-400/30'
                    : 'border-white/15 bg-white/[0.03]',
              ]"
            >
              <span v-if="password.length >= i" class="w-3.5 h-3.5 rounded-full bg-gold-400" />
            </div>
          </div>

          <input
            ref="pwdInput"
            v-model="password"
            type="password"
            maxlength="6"
            class="absolute opacity-0 w-px h-px pointer-events-none"
          />

          <div class="flex justify-between px-5">
            <a class="text-[13px] text-gold-400 cursor-pointer" @click="showPwd = !showPwd">
              {{ showPwd ? '隐藏' : '显示' }}
            </a>
            <a class="text-[13px] text-gold-400 cursor-pointer">忘记密码？</a>
          </div>
        </div>

        <!-- Security tip -->
        <div class="bg-blue-500/8 border border-blue-500/20 rounded-xl p-3 text-sm text-blue-400 mb-6">
          🔐 您的支付信息已通过SSL加密保护
        </div>

        <!-- Actions -->
        <UButton
          block
          size="xl"
          :disabled="password.length < 6"
          class="bg-gradient-to-br from-gold-400 to-[#ffaa00] text-[#0a0a0f] font-extrabold rounded-xl mb-3 disabled:opacity-40"
          @click="step = 2"
        >
          ✓ 确认并支付
        </UButton>
        <UButton
          block
          variant="outline"
          color="neutral"
          size="lg"
          class="rounded-xl"
          @click="navigateTo('/order-confirm')"
        >
          ← 取消支付
        </UButton>
      </div>

      <!-- ── Step 2 · Processing ── -->
      <div v-if="step === 2" class="text-center pt-5">
        <!-- 3-ring spinner -->
        <div class="w-[120px] h-[120px] relative mx-auto mb-6">
          <div class="absolute inset-0 rounded-full border-[3px] border-transparent border-t-gold-400 animate-[spin_1s_linear_infinite]" />
          <div class="absolute inset-3 rounded-full border-[3px] border-transparent border-b-gold-400 animate-[spin_1.5s_linear_infinite_reverse]" />
          <div class="absolute inset-6 rounded-full border-[3px] border-transparent border-l-gold-400 animate-[spin_2s_linear_infinite]" />
          <div class="absolute inset-9 flex items-center justify-center text-2xl font-black text-gold-400">
            支
          </div>
        </div>

        <div class="text-xl font-bold text-white mb-2">正在处理支付...</div>
        <div class="text-sm text-white/50 mb-6">请勿关闭页面，正在与支付网关通信</div>

        <UProgress :value="progress" size="sm" color="warning" class="mb-5" />

        <div class="flex justify-between px-4 py-3 bg-white/[0.03] rounded-xl text-xs text-white/50 mb-6">
          <span>订单号: ORD202604150088</span>
          <span>支付宝</span>
          <span>$42.94</span>
        </div>

        <UButton
          block
          variant="outline"
          color="neutral"
          size="lg"
          class="rounded-xl"
          @click="navigateTo('/order-confirm')"
        >
          取消支付
        </UButton>
      </div>

      <!-- ── Step 3 · Waiting ── -->
      <div v-if="step === 3" class="text-center pt-10">
        <div class="text-[64px] mb-5 animate-pulse">⏳</div>
        <div class="text-xl font-bold text-white mb-6">正在确认支付结果...</div>

        <UProgress :value="waitProgress" size="sm" color="info" class="mb-2" />
        <div class="text-sm text-blue-500 mb-4">{{ waitProgress }}%</div>

        <div class="p-3 bg-orange-500/10 border border-orange-500/20 rounded-xl text-[13px] text-orange-400 mb-3">
          ⚠️ 如已成功付款，请勿重复支付！
        </div>
        <div class="text-[13px] text-white/50 mb-6">预计等待: &lt; 30秒</div>

        <UButton
          block
          size="xl"
          class="bg-gradient-to-br from-gold-400 to-[#ffaa00] text-[#0a0a0f] font-extrabold rounded-xl"
          @click="navigateTo('/orders')"
        >
          查看订单详情
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const step = ref(1)
const password = ref('')
const showPwd = ref(false)
const progress = ref(0)
const waitProgress = ref(0)

watch(step, (val) => {
  if (val === 2) {
    const timer = setInterval(() => {
      progress.value += 5
      if (progress.value >= 100) {
        clearInterval(timer)
        step.value = 3
      }
    }, 200)
  }
  if (val === 3) {
    const timer = setInterval(() => {
      waitProgress.value += 3
      if (waitProgress.value >= 100) {
        clearInterval(timer)
      }
    }, 150)
  }
})
</script>
