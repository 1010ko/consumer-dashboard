<template>
  <span class="ac-pill" :class="`ac-pill--${tone || 'muted'}`"><slot /></span>
</template>

<script setup lang="ts">
/** 白卡（.ac-panel）里用的状态角标：全局 .badge 是给深色底调的，放在白底上对比度不够。 */
defineProps<{ tone?: 'ok' | 'warn' | 'error' | 'brand' | 'muted' }>()
</script>

<style scoped>
.ac-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 9999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.ac-pill--ok { background: #dcfce7; color: #15803d; }
.ac-pill--warn { background: #fef3c7; color: #92400e; }
.ac-pill--error { background: #fee2e2; color: #b91c1c; }
.ac-pill--brand { background: #ede9fe; color: #4f30e6; }
.ac-pill--muted { background: #f1edf4; color: #6f5b7b; }
</style>
