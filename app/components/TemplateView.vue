<template>
  <component :is="view" :vm="vm">
    <slot />
  </component>
</template>

<script setup lang="ts">
import { resolveTemplateView } from '~/templates/registry'

/** name 对应 templates/<模板>/views/<name>View.vue；默认插槽透传给视图（Layout 用来放页面） */
const props = defineProps<{ name: string, vm: object }>()

const { store } = useStoreContext()
// 商城选的模板没有这个视图（或店面不认识该模板）时 registry 回落 default
const view = computed(() => resolveTemplateView(store.value?.templateId || 'default', props.name))
</script>
