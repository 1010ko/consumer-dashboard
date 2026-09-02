<template>
  <component
    :is="to ? NuxtLink : 'button'"
    :to="to"
    class="menu-item"
    :class="{ 'menu-item--active': isActive, 'justify-center': compact }"
    :title="compact ? label : undefined"
    @click="emit('click')"
  >
    <span class="menu-item__icon">
      <UIcon :name="icon" class="size-5" />
    </span>
    <span v-if="!compact" class="menu-item__label">{{ label }}</span>
    <span v-if="!compact && badge" class="badge badge--accent mr-2">{{ badge }}</span>
  </component>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

const props = defineProps<{
  to?: string
  icon: string
  label: string
  compact?: boolean
  exact?: boolean
  active?: boolean
  badge?: string | number
}>()
const emit = defineEmits<{ click: [] }>()

const route = useRoute()

const isActive = computed(() => {
  if (props.active !== undefined) return props.active
  if (!props.to) return false
  const path = props.to.split('?')[0]!
  if (props.exact) return route.path === path && !route.query.category
  return route.path === path || route.path.startsWith(path + '/')
})
</script>
