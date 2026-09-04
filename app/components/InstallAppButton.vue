<template>
  <!-- Compact: 48px icon button with slide-in tooltip -->
  <NuxtLink
    v-if="compact"
    to="/install-app"
    class="menu-item install-app install-app--btn"
    :class="{ 'menu-item--active': isActive }"
    :aria-label="$t('install.navLabel')"
    @mouseenter="onEnter"
  >
    <span class="menu-item__icon">
      <UIcon name="i-lucide-download" class="size-5" />
    </span>
    <span class="menu-item__shine" aria-hidden="true" />
    <span class="menu-item__tip" :style="{ '--tip-top': tipTop }" role="tooltip">{{ $t('install.navLabel') }}</span>
  </NuxtLink>

  <!-- Full: gradient card — app icon, label + platform glyphs, trailing arrow -->
  <NuxtLink
    v-else
    to="/install-app"
    class="install-app install-app--link group"
    :class="{ 'install-app--active': isActive }"
  >
    <img src="/icons/icon-192.png" alt="" class="install-app__img" width="40" height="40" />
    <span class="install-app__text">{{ $t('install.navLabel') }}</span>
    <span class="install-app__icons">
      <UIcon name="i-simple-icons-apple" class="size-3.5" />
      <UIcon name="i-simple-icons-android" class="size-3.5" />
      <UIcon name="i-lucide-monitor" class="size-3.5" />
    </span>
    <span class="install-app__icon">
      <UIcon name="i-lucide-arrow-right" class="size-4" />
    </span>
    <span class="menu-item__shine" aria-hidden="true" />
  </NuxtLink>
</template>

<script setup lang="ts">
const props = defineProps<{ compact?: boolean }>()
const route = useRoute()
const isActive = computed(() => route.path === '/install-app')

const tipTop = ref('0px')
function onEnter(e: MouseEvent) {
  if (!props.compact) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  tipTop.value = `${Math.min(r.top + r.height / 2, window.innerHeight - 40)}px`
}
</script>
