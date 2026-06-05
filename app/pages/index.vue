<template>
  <div class="pb-24">
    <AppHeader />
    <div class="max-w-300 mx-auto px-5 pt-5">
    <!-- Banner -->
    <section
      class="bg-gradient-to-br from-dark-300 via-dark-400 to-blue-900 rounded-[20px] p-7 relative overflow-hidden border border-gold-400/15 mb-7"
    >
      <div
        class="absolute -top-1/2 -right-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(255,215,0,0.08)_0%,transparent_60%)] animate-pulse"
      />
      <div class="relative z-[1]">
        <div class="text-xs font-bold tracking-[3px] text-gold-400 mb-2 uppercase">
          限时优惠
        </div>
        <div class="text-3xl font-black uppercase leading-tight mb-4">
          限时<span class="text-gold-400">优惠</span><br />即时充值
        </div>
        <UButton
          size="lg"
          class="bg-gradient-to-br from-gold-400 to-gold-500 text-dark-100 font-extrabold uppercase tracking-wider rounded-[14px] px-8 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,215,0,0.4)] transition-all"
          @click="navigateTo('/products')"
        >
          立即购买
        </UButton>
      </div>
    </section>

    <!-- Section 1: New Arrivals (P001-P004) -->
    <section class="mb-8">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-extrabold text-white flex items-center gap-2">
          <span class="w-1 h-[18px] bg-gold-400 rounded-sm" />
          新品上市
        </h2>
        <UBadge color="primary" variant="subtle" size="sm">NEW</UBadge>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div
          v-for="p in newArrivals"
          :key="p.id"
          class="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-xl"
          @click="navigateTo(`/product-detail/${p.id}`)"
        >
          <div class="h-40 relative overflow-hidden flex items-center justify-center">
            <img :src="p.image" :alt="p.name" class="w-full h-full object-cover" />
            <UBadge
              v-if="p.tag"
              color="primary"
              size="xs"
              class="absolute top-2.5 left-2.5 uppercase font-bold"
            >
              {{ p.tag }}
            </UBadge>
          </div>
          <div class="p-3.5">
            <div class="text-[13px] font-bold text-white leading-tight mb-1">
              {{ p.name }}
            </div>
            <div class="text-[11px] text-gray-500 leading-tight mb-2.5">
              {{ p.desc }}
            </div>
            <div class="flex justify-between items-center">
              <div>
                <span class="text-lg font-black text-gold-400">
                  <small class="text-[11px]">$</small>{{ p.price.toFixed(2) }}
                </span>
              </div>
              <UButton
                icon="i-heroicons-plus"
                variant="subtle"
                color="primary"
                size="xs"
                class="rounded-[10px]"
                @click.stop
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 2: Game Top-Up (P005-P008) -->
    <section class="mb-8">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-extrabold text-white flex items-center gap-2">
          <span class="w-1 h-[18px] bg-gold-400 rounded-sm" />
          游戏充值
        </h2>
        <UBadge color="primary" variant="subtle" size="sm">TOP-UP</UBadge>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div
          v-for="p in topUpProducts"
          :key="p.id"
          class="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-xl"
          @click="navigateTo(`/product-detail/${p.id}`)"
        >
          <div class="h-40 relative overflow-hidden flex items-center justify-center">
            <img :src="p.image" :alt="p.name" class="w-full h-full object-cover" />
            <UBadge
              v-if="p.tag"
              color="primary"
              size="xs"
              class="absolute top-2.5 left-2.5 uppercase font-bold"
            >
              {{ p.tag }}
            </UBadge>
          </div>
          <div class="p-3.5">
            <div class="text-[13px] font-bold text-white leading-tight mb-1">
              {{ p.name }}
            </div>
            <div class="text-[11px] text-gray-500 leading-tight mb-2.5">
              {{ p.desc }}
            </div>
            <div class="flex justify-between items-center">
              <div>
                <span class="text-lg font-black text-gold-400">
                  <small class="text-[11px]">$</small>{{ p.price.toFixed(2) }}
                </span>
              </div>
              <UButton
                icon="i-heroicons-plus"
                variant="subtle"
                color="primary"
                size="xs"
                class="rounded-[10px]"
                @click.stop
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 3: Popular Games (P009-P012) -->
    <section class="mb-8">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-extrabold text-white flex items-center gap-2">
          <span class="w-1 h-[18px] bg-gold-400 rounded-sm" />
          热门游戏
        </h2>
        <UBadge color="primary" variant="subtle" size="sm">HOT</UBadge>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div
          v-for="p in popularProducts"
          :key="p.id"
          class="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-xl"
          @click="navigateTo(`/product-detail/${p.id}`)"
        >
          <div class="h-40 relative overflow-hidden flex items-center justify-center">
            <img :src="p.image" :alt="p.name" class="w-full h-full object-cover" />
            <UBadge
              v-if="p.tag"
              color="primary"
              size="xs"
              class="absolute top-2.5 left-2.5 uppercase font-bold"
            >
              {{ p.tag }}
            </UBadge>
          </div>
          <div class="p-3.5">
            <div class="text-[13px] font-bold text-white leading-tight mb-1">
              {{ p.name }}
            </div>
            <div class="text-[11px] text-gray-500 leading-tight mb-2.5">
              {{ p.desc }}
            </div>
            <div class="flex justify-between items-center">
              <div>
                <span class="text-lg font-black text-gold-400">
                  <small class="text-[11px]">$</small>{{ p.price.toFixed(2) }}
                </span>
              </div>
              <UButton
                icon="i-heroicons-plus"
                variant="subtle"
                color="primary"
                size="xs"
                class="rounded-[10px]"
                @click.stop
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 4: Gift Cards (P013-P016) -->
    <section class="mb-8">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-extrabold text-white flex items-center gap-2">
          <span class="w-1 h-[18px] bg-gold-400 rounded-sm" />
          充值卡
        </h2>
        <UBadge color="primary" variant="subtle" size="sm">CARDS</UBadge>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div
          v-for="p in giftCards"
          :key="p.id"
          class="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/20 hover:shadow-xl"
          @click="navigateTo(`/product-detail/${p.id}`)"
        >
          <div class="h-40 relative overflow-hidden flex items-center justify-center">
            <img :src="p.image" :alt="p.name" class="w-full h-full object-cover" />
          </div>
          <div class="p-3.5">
            <div class="text-[13px] font-bold text-white leading-tight mb-1">
              {{ p.name }}
            </div>
            <div class="text-[11px] text-gray-500 leading-tight mb-2.5">
              {{ p.desc }}
            </div>
            <div class="flex justify-between items-center">
              <div>
                <span class="text-lg font-black text-gold-400">
                  <small class="text-[11px]">$</small>{{ p.price.toFixed(2) }}
                </span>
              </div>
              <UButton
                icon="i-heroicons-plus"
                variant="subtle"
                color="primary"
                size="xs"
                class="rounded-[10px]"
                @click.stop
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- More Button -->
    <div class="text-center mt-3 mb-6">
      <UButton
        variant="outline"
        color="primary"
        size="lg"
        class="rounded-[14px] px-12 font-extrabold uppercase tracking-wider border-2 hover:bg-gold-400/15 hover:border-gold-400 hover:scale-105 transition-all"
        @click="navigateTo('/products')"
      >
        → 查看更多 ←
      </UButton>
    </div>
    </div>
    <AppFooter />
  </div>
</template>

<script setup lang="ts">
const { products } = useMockData()
const newArrivals = products.slice(0, 4)
const topUpProducts = products.slice(4, 8)
const popularProducts = computed(() => [
  { ...products[0]!, tag: '#1' },
  { ...products[1]! },
  { ...products[2]! },
  { ...products[3]!, tag: 'New' },
])
const giftCards = [
  { id: 'P013', name: 'Google Play $10', desc: 'Gift Card', price: 10.00, image: '/images/prod-card-google.svg', tag: '', category: 'other' },
  { id: 'P014', name: 'Apple iTunes $10', desc: 'Gift Card', price: 10.00, image: '/images/prod-card-itunes.svg', tag: '', category: 'other' },
  { id: 'P015', name: 'Steam Wallet $20', desc: 'PC Gaming', price: 20.00, image: '/images/prod-card-steam.svg', tag: '', category: 'other' },
  { id: 'P016', name: 'PSN Card $25', desc: 'PlayStation Network', price: 25.00, image: '/images/prod-card-psn.svg', tag: '', category: 'other' },
]
</script>
