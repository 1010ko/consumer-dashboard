<template>
  <NuxtLink :to="to" class="ac-tile group" @click="cacheCover">
    <div class="ac-tile__art">
      <img
        v-if="product.coverImageUrl"
        :src="product.coverImageUrl"
        :alt="product.name"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div v-else class="flex h-full w-full items-center justify-center text-n32">
        <UIcon name="i-lucide-gamepad-2" class="size-8" />
      </div>
      <span v-if="product.tags?.length" class="badge absolute left-2 top-2 bg-accent text-white">{{ product.tags[0] }}</span>
      <span v-if="product.soldOut" class="badge badge--neutral absolute right-2 top-2">{{ $t('common.soldOut') }}</span>
      <svg class="ac-tile__wave" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 7 C10 1 20 1 30 6 S50 12 60 6 S80 0 90 6 S110 12 120 5 V12 H0 Z" fill="currentColor" />
      </svg>
    </div>
    <div class="ac-tile__name">{{ product.name }}</div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { ProductCardData } from '~/composables/useProductCard'

const props = defineProps<{ product: ProductCardData, major?: boolean }>()
const { to, cacheCover } = useProductCard(props)
</script>
