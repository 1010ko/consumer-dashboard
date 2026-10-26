<template>
  <div class="w-full flex" :class="compact ? 'justify-center' : ''">
    <Transition name="install-swap" mode="out-in">
      <!-- Compact: 48px icon button with slide-in tooltip -->
      <NuxtLink
        v-if="compact"
        key="compact"
        :to="storeContext.path('/install-app')"
        class="menu-item relative flex h-12 w-12 items-center justify-center rounded-10 bg-n8 no-underline transition-colors hover:bg-n12"
        :class="{ 'menu-item--active bg-n12': isActive }"
        :aria-label="$t('install.navLabel')"
        @mouseenter="onEnter"
      >
        <span class="flex h-10 w-10 shrink-0 items-center justify-center">
          <img
            :src="storeLogo || '/logo.svg'"
            :alt="storeName"
            width="28"
            height="28"
            style="width: 28px; height: 28px; max-width: 28px; max-height: 28px; object-fit: contain;"
            class="h-7 w-7 rounded-lg object-contain"
          />
        </span>
        <span class="menu-item__shine" aria-hidden="true" />
        <span class="menu-item__tip" :style="{ '--tip-top': tipTop }" role="tooltip">{{ $t('install.navLabel') }}</span>
      </NuxtLink>

      <!-- Full: gradient card — app icon, label + platform glyphs, trailing arrow -->
      <NuxtLink
        v-else
        key="full"
        :to="storeContext.path('/install-app')"
        class="group relative flex w-full items-center gap-3 overflow-hidden rounded-xl py-2 pl-4 pr-3.5 no-underline shadow-[inset_0_1px_0_0_var(--color-n8)] transition-all duration-150 hover:shadow-[inset_0_1px_0_0_var(--color-accent-32)]"
        :class="{ 'shadow-[inset_0_1px_0_0_var(--color-accent-32)]': isActive }"
        style="background: linear-gradient(90deg, var(--color-accent-32) 0%, var(--color-accent-16) 50%, transparent 100%), var(--color-n8);"
      >
        <!-- App icon -->
        <img
          :src="storeLogo || '/logo.svg'"
          :alt="storeName"
          width="32"
          height="32"
          style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;"
          class="relative z-10 h-8 w-8 shrink-0 rounded-lg object-contain"
        />

        <!-- Text + Device glyphs -->
        <div class="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="text-xs font-bold leading-4 tracking-tight text-fg">
            {{ $t('install.navLabel') }}
          </span>
          <span class="flex items-center gap-1.5 text-n56">
            <UIcon name="i-simple-icons-apple" class="!size-4" />
            <UIcon name="i-simple-icons-android" class="!size-4" />
            <UIcon name="i-lucide-monitor" class="!size-4" />
          </span>
        </div>

        <!-- Arrow -->
        <span class="relative z-10 ml-auto flex size-6 shrink-0 items-center justify-center text-n56 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-accent">
          <UIcon name="i-lucide-arrow-right" class="size-4" />
        </span>

        <span class="menu-item__shine" aria-hidden="true" />
      </NuxtLink>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const storeContext = useStoreContext()
const props = defineProps<{ compact?: boolean }>()
const route = useRoute()
const isActive = computed(() => route.path === '/install-app')

const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')
const storeName = computed(() => storeContext.storeName.value || storeContext.store.value?.storeName || 'Store')

const tipTop = ref('0px')
function onEnter(e: MouseEvent) {
  if (!props.compact) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  tipTop.value = `${Math.min(r.top + r.height / 2, window.innerHeight - 40)}px`
}
</script>

<style scoped>
.install-swap-enter-active,
.install-swap-leave-active {
  transition: opacity 0.18s cubic-bezier(0.4, 0, 0.2, 1), transform 0.18s cubic-bezier(0.4, 0, 0.2, 1);
}
.install-swap-enter-from,
.install-swap-leave-to {
  opacity: 0;
  transform: scale(0.92);
}
</style>
