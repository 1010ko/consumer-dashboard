<template>
  <div class="relative">
    <ArcadeTile :product="product" />

    <!-- 叠在封面上的操作（取消收藏 / 删除 / 时间角标）：封面是正方形，用同尺寸的定位层对齐 -->
    <div v-if="!selectable" class="pointer-events-none absolute inset-x-0 top-0 aspect-square">
      <div v-if="$slots.corner" class="absolute left-2 top-2">
        <slot name="corner" />
      </div>
      <div v-if="$slots.actions" class="pointer-events-auto absolute right-2 top-2 flex items-center gap-1.5">
        <slot name="actions" />
      </div>
    </div>

    <!-- 批量管理：整卡变成勾选按钮，不再跳转详情 -->
    <button
      v-else
      type="button"
      class="absolute inset-0 rounded-xl transition-[background-color,box-shadow] duration-150"
      :class="selected ? 'bg-black/10' : 'bg-black/40 hover:bg-black/25'"
      :style="selected ? 'box-shadow: inset 0 0 0 2px var(--color-accent)' : ''"
      :aria-pressed="selected"
      :aria-label="product.name"
      @click="emit('toggle')"
    >
      <span
        class="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-150"
        :style="selected
          ? 'background: var(--color-accent); color: #fff'
          : 'background: rgb(255 255 255 / 0.15); box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.7); color: transparent'"
      >
        <UIcon name="i-lucide-check" style="width: 14px; height: 14px" />
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
/** 收藏 / 足迹用的商品卡：普通态在封面上叠操作按钮，批量管理态整卡可勾选。 */
import type { ProductCardData } from '~/composables/useProductCard'
import ArcadeTile from './ArcadeTile.vue'

withDefaults(defineProps<{
  product: ProductCardData
  selectable?: boolean
  selected?: boolean
}>(), { selectable: false, selected: false })

const emit = defineEmits<{ toggle: [] }>()
</script>
