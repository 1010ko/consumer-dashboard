<template>
  <component :is="view" :vm="vm" />
</template>

<script setup lang="ts">
import { resolveTemplateView } from '~/templates/registry'

/** name 对应 templates/<模板>/views/<name>View.vue */
const props = defineProps<{ name: string, vm: object }>()

// 商城尚未带模板 id，统一走 default；接入 store.template_id 后从商城上下文取。
const view = computed(() => resolveTemplateView('default', props.name))
</script>
