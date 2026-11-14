<template>
  <div class="relative">
    <MarketProductCard :product="product" :show-from="showFrom" />

    <!-- 叠在封面上的操作（收藏 / 删除 / 时间角标）：封面是正方形，用同尺寸的定位层对齐封面底边 -->
    <div v-if="!selectable" class="pointer-events-none absolute inset-x-0 top-0 aspect-square">
      <div v-if="$slots.corner" class="absolute bottom-2 left-2">
        <slot name="corner" />
      </div>
      <div v-if="$slots.actions" class="pointer-events-auto absolute bottom-2 right-2 flex items-center gap-1.5">
        <slot name="actions" />
      </div>
    </div>

    <!-- 批量管理：整卡变成勾选按钮，不再跳转详情 -->
    <button
      v-else
      type="button"
      class="absolute inset-0 rounded-lg transition-[background-color,box-shadow] duration-150"
      :class="selected ? 'bg-white/10' : 'bg-white/40 hover:bg-white/20'"
      :style="selected ? 'box-shadow: inset 0 0 0 2px var(--color-accent)' : 'box-shadow: inset 0 0 0 1px var(--mk-line)'"
      :aria-pressed="selected"
      :aria-label="product.name"
      @click="emit('toggle')"
    >
      <span
        class="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-150"
        :style="selected
          ? 'background: var(--color-accent); color: var(--color-ink)'
          : 'background: rgb(255 255 255 / 0.9); box-shadow: inset 0 0 0 1.5px var(--color-n32); color: transparent'"
      >
        <UIcon name="i-lucide-check" style="width: 14px; height: 14px" />
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
/** 收藏 / 足迹用的商品卡：普通态在封面上叠操作按钮，批量管理态整卡可勾选。 */
import type { ProductCardData } from '~/composables/useProductCard'
import MarketProductCard from './MarketProductCard.vue'

withDefaults(defineProps<{
  product: ProductCardData
  selectable?: boolean
  selected?: boolean
  showFrom?: boolean
}>(), { selectable: false, selected: false, showFrom: false })

const emit = defineEmits<{ toggle: [] }>()
</script>
