<template>
  <component
    :is="to ? NuxtLink : 'button'"
    :to="to"
    :type="to ? undefined : 'button'"
    class="menu-item menu-reveal"
    :class="{ 'menu-item--active': isActive }"
    :aria-label="compact ? label : undefined"
    @click="emit('click')"
    @mouseenter="onEnter"
  >
    <span class="menu-item__icon">
      <UIcon :name="icon" class="size-5" />
    </span>
    <span class="menu-item__label">{{ label }}</span>
    <span v-if="badge" class="menu-item__trailing badge badge--accent">{{ badge }}</span>
    <span class="menu-item__shine" aria-hidden="true" />
    <span v-if="compact" class="menu-item__tip" :style="{ '--tip-top': tipTop }" role="tooltip">{{ label }}</span>
  </component>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'
import { stripStorePrefix } from '~/utils/store-context'

const props = withDefaults(defineProps<{
  to?: string
  icon: string
  label: string
  compact?: boolean
  exact?: boolean
  active?: boolean | null
  badge?: string | number
}>(), {
  active: null,
})
const emit = defineEmits<{ click: [] }>()

const route = useRoute()

const isActive = computed(() => {
  if (props.active !== null) return props.active
  if (!props.to) return false
  const path = stripStorePrefix(props.to).split('?')[0]!
  const currentPath = stripStorePrefix(route.path)
  if (props.exact) return currentPath === path && !route.query.category
  if (path === '/orders' && currentPath.startsWith('/order-detail')) return true
  if (path === '/products' && currentPath.startsWith('/product-detail')) return true
  return currentPath === path || currentPath.startsWith(path + '/')
})

/* Compact tooltip is position:fixed – anchor it to the item's vertical centre. */
const tipTop = ref('0px')
function onEnter(e: MouseEvent) {
  if (!props.compact) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  tipTop.value = `${Math.min(r.top + r.height / 2, window.innerHeight - 40)}px`
}
</script>
