<template>
  <Transition name="ad-consent">
    <div
      v-if="open"
      role="dialog"
      :aria-label="$t('adConsent.title')"
      data-testid="ad-consent-banner"
      class="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-2xl flex-col gap-3 rounded-2xl border border-n12 bg-n8/95 p-4 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center"
    >
      <div class="min-w-0 flex-1">
        <p class="text-sm font-bold text-fg">{{ $t('adConsent.title') }}</p>
        <p class="text-xs text-n56">{{ $t('adConsent.desc') }}</p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <button
          type="button"
          class="btn btn--sm whitespace-nowrap"
          data-testid="ad-consent-decline"
          @click="ads.setConsent(false)"
        >
          {{ $t('adConsent.decline') }}
        </button>
        <button
          type="button"
          class="btn btn--filled btn--sm whitespace-nowrap"
          data-testid="ad-consent-accept"
          @click="ads.setConsent(true)"
        >
          {{ $t('adConsent.accept') }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
/** 投放追踪同意横幅：商城要求同意、且配置了投放像素、访客还没选过时出现（见 useAdTracking）。 */
const ads = useAdTracking()
const open = useState('ad-consent-prompt', () => false)
</script>

<style scoped>
.ad-consent-enter-active,
.ad-consent-leave-active {
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.ad-consent-enter-from,
.ad-consent-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
