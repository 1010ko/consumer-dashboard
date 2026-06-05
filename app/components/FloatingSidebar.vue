<template>
  <div class="fixed right-5 top-1/2 -translate-y-1/2 z-999 flex flex-col gap-3 max-md:right-3 max-md:gap-2.5">
    <NuxtLink to="/cart" class="group relative w-14 h-14 rounded-2xl bg-[#0f0f19]/95 border border-gold-400/30 backdrop-blur-xl flex items-center justify-center text-2xl text-gold-400 transition-all hover:scale-110 hover:border-gold-400/60 shadow-[0_4px_16px_rgba(0,0,0,0.4)] max-md:w-12 max-md:h-12 max-md:text-xl">
      🛒
      <span v-if="cartCount > 0" class="absolute -top-1.5 -right-1.5 min-w-5 h-5 bg-red-500 text-white text-[11px] font-extrabold rounded-full flex items-center justify-center px-1.5 border-2 border-dark-900">
        {{ cartCount }}
      </span>
      <span class="absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 bg-[#0f0f19]/98 border border-gold-400/20 rounded-lg px-3 py-1.5 text-sm font-semibold text-white opacity-0 invisible group-hover:opacity-100 group-hover:visible whitespace-nowrap pointer-events-none transition-all max-md:hidden">
        购物车
      </span>
    </NuxtLink>

    <button class="group relative w-14 h-14 rounded-2xl bg-[#0f0f19]/95 border border-gold-400/30 backdrop-blur-xl flex items-center justify-center text-2xl text-gold-400 transition-all hover:scale-110 hover:border-gold-400/60 shadow-[0_4px_16px_rgba(0,0,0,0.4)] max-md:w-12 max-md:h-12 max-md:text-xl" @click="showService = true">
      💬
      <span class="absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 bg-[#0f0f19]/98 border border-gold-400/20 rounded-lg px-3 py-1.5 text-sm font-semibold text-white opacity-0 invisible group-hover:opacity-100 group-hover:visible whitespace-nowrap pointer-events-none transition-all max-md:hidden">
        在线客服
      </span>
    </button>

    <button v-if="showBackTop" class="group relative w-14 h-14 rounded-2xl bg-[#0f0f19]/95 border border-gold-400/30 backdrop-blur-xl flex items-center justify-center text-2xl text-gold-400 transition-all hover:scale-110 hover:border-gold-400/60 shadow-[0_4px_16px_rgba(0,0,0,0.4)] max-md:w-12 max-md:h-12 max-md:text-xl" @click="scrollToTop">
      ↑
      <span class="absolute right-[calc(100%+12px)] top-1/2 -translate-y-1/2 bg-[#0f0f19]/98 border border-gold-400/20 rounded-lg px-3 py-1.5 text-sm font-semibold text-white opacity-0 invisible group-hover:opacity-100 group-hover:visible whitespace-nowrap pointer-events-none transition-all max-md:hidden">
        返回顶部
      </span>
    </button>

    <ServiceModal v-if="showService" @close="showService = false" />
  </div>
</template>


<script setup lang="ts">
const cartCount = ref(3)
const showService = ref(false)
const showBackTop = ref(false)

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', () => {
    showBackTop.value = window.scrollY > 400
  }, { passive: true })
})
</script>