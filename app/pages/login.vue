<template>
  <div class="min-h-screen bg-dark-800 flex flex-col items-center">
    <!-- Logo Header -->
    <header class="flex justify-between items-center px-5 py-4 w-full max-w-125 mx-auto">
      <NuxtLink to="/" class="flex items-center gap-2 no-underline">
        <span class="w-8 h-8 flex items-center justify-center">
          <img src="/logo.png" alt="FuloMax" class="max-w-full max-h-full object-contain" />
        </span>
        <span class="text-gold-400 font-black text-xl">FuloMax</span>
      </NuxtLink>
      <NuxtLink to="/" class="text-[13px] text-gray-500 no-underline hover:text-gold-400 transition-colors">
        ← 返回首页
      </NuxtLink>
    </header>

    <!-- Auth Container -->
    <div class="w-full max-w-100 mx-auto mt-10 p-9 bg-white/3 border border-white/8 rounded-[20px] backdrop-blur-xl">
      <!-- Title -->
      <div class="text-center mb-8">
        <h1 class="text-[26px] font-black text-gold-400 text-center mb-2">欢迎回来</h1>
        <p class="text-[13px] text-gray-500 text-center">演示账号：13800138000 / 密码 123456</p>
      </div>

      <!-- Form -->
      <form @submit.prevent="handleLogin" class="space-y-0">
        <div class="mb-5">
          <UFormField label="手机号 / 邮箱" name="account">
            <UInput
              v-model="account"
              type="text"
              size="lg"
              placeholder="请输入手机号或邮箱"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="mb-5">
          <UFormField label="密码" name="password">
            <UInput
              v-model="password"
              type="password"
              size="lg"
              placeholder="请输入密码"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="flex justify-between items-center mb-6">
          <UCheckbox v-model="remember" label="记住我" />
          <span class="text-[13px] text-gold-400 cursor-pointer">忘记密码？</span>
        </div>

        <UButton
          type="submit"
          size="lg"
          color="primary"
          block
          class="tracking-[2px] font-extrabold"
        >
          登 录
        </UButton>

        <div class="text-center mt-5 text-[13px] text-gray-500">
          首次登陆？<span class="text-gold-400 font-semibold cursor-pointer">立即注册</span>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })
const account = ref('13800138000')
const password = ref('123456')
const remember = ref(true)
const handleLogin = () => navigateTo('/')
</script>
