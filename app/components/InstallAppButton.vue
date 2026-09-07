<template>
  <!-- Compact: 48px icon button with slide-in tooltip -->
  <NuxtLink
    v-if="compact"
    to="/install-app"
    class="menu-item relative flex h-12 w-12 items-center justify-center rounded-10 bg-n8 no-underline transition-colors hover:bg-n12"
    :class="{ 'menu-item--active bg-n12': isActive }"
    :aria-label="$t('install.navLabel')"
    @mouseenter="onEnter"
  >
    <span class="flex h-10 w-10 shrink-0 items-center justify-center text-n56">
      <UIcon name="i-lucide-download" class="size-5" />
    </span>
    <span class="menu-item__shine" aria-hidden="true" />
    <span class="menu-item__tip" :style="{ '--tip-top': tipTop }" role="tooltip">{{ $t('install.navLabel') }}</span>
  </NuxtLink>

  <!-- Full: gradient card — app icon, label + platform glyphs, trailing arrow -->
  <NuxtLink
    v-else
    to="/install-app"
    class="group relative flex w-full items-center gap-3 overflow-hidden rounded-xl py-2.5 pl-4 pr-3.5 no-underline shadow-[inset_0_1px_0_0_var(--color-n8)] transition-all duration-150 hover:shadow-[inset_0_1px_0_0_var(--color-accent-32)]"
    :class="{ 'shadow-[inset_0_1px_0_0_var(--color-accent-32)]': isActive }"
    style="background: linear-gradient(90deg, var(--color-accent-32) 0%, var(--color-accent-16) 50%, transparent 100%), var(--color-n8);"
  >
    <!-- App icon -->
    <img
      src="/icons/icon-192.png"
      alt=""
      class="relative z-10 h-10 w-10 shrink-0 rounded-[8px] object-cover"
    />

    <!-- Text + Device glyphs -->
    <div class="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="text-md font-bold leading-4 tracking-tight text-white">
        {{ $t('install.navLabel') }}
      </span>
      <span class="flex items-center gap-1.5 text-n56">
        <UIcon name="i-simple-icons-apple" class="size-3.5" />
        <UIcon name="i-simple-icons-android" class="size-3.5" />
        <UIcon name="i-lucide-monitor" class="size-3.5" />
      </span>
    </div>

    <!-- Arrow -->
    <span class="relative z-10 ml-auto flex size-6 shrink-0 items-center justify-center text-n56 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-accent">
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
