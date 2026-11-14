<template>
  <footer class="mk-footer mt-16 border-t border-n8 bg-white">
    <div class="mk-container grid grid-cols-2 gap-x-6 gap-y-8 py-10 tab:grid-cols-3 desk:grid-cols-[1.4fr_repeat(4,1fr)]">
      <div class="col-span-2 flex flex-col gap-3 tab:col-span-3 desk:col-span-1">
        <NuxtLink :to="storeContext.path('/')" class="flex items-center gap-2 no-underline">
          <img v-if="storeLogo" :src="storeLogo" :alt="storeName" class="h-8 w-8 object-contain" />
          <UIcon v-else name="i-lucide-store" class="size-7" />
          <span class="truncate text-base font-bold">{{ storeName }}</span>
        </NuxtLink>
        <p class="max-w-xs text-sm leading-6 opacity-60">{{ $t('footer.tagline') }}</p>
        <a v-if="supportEmail" :href="`mailto:${supportEmail}`" class="mk-footer__link inline-flex items-center gap-1.5 no-underline">
          <UIcon name="i-lucide-mail" class="size-4" />{{ supportEmail }}
        </a>
        <p v-if="serviceHours" class="whitespace-pre-line text-sm opacity-60">{{ serviceHours }}</p>
        <div v-if="socials.length" class="flex flex-wrap gap-2">
          <a
            v-for="s in socials"
            :key="s.label"
            :href="s.href"
            :title="s.label"
            target="_blank"
            rel="noopener noreferrer"
            class="flex h-9 w-9 items-center justify-center rounded-full bg-n4 transition-colors hover:bg-n8"
          >
            <UIcon :name="s.icon" class="size-4" />
          </a>
        </div>
      </div>

      <div v-for="group in groups" :key="group.title" class="flex flex-col">
        <div class="mb-2 text-sm font-semibold">{{ group.title }}</div>
        <component
          :is="link.to ? NuxtLink : 'button'"
          v-for="link in group.links"
          :key="link.label"
          :to="link.to"
          :type="link.to ? undefined : 'button'"
          class="mk-footer__link no-underline"
          @click="link.onClick?.()"
        >
          {{ link.label }}
        </component>
      </div>
    </div>

    <div class="border-t border-n8">
      <div class="mk-container flex flex-col gap-2 py-4 text-xs tab:flex-row tab:items-center tab:justify-between">
        <span class="opacity-60">© 2026 {{ storeName }}. {{ $t('footer.rightsReserved') }}</span>
        <button type="button" class="mk-footer__link inline-flex items-center gap-1.5 self-start py-0 text-xs tab:self-auto" @click="openRegionModal">
          <UIcon name="i-lucide-globe" class="size-3.5" />
          {{ regionLangStore.region }} · {{ regionLangStore.currentLangLabel }}
        </button>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

const regionLangStore = useRegionLangStore()
const storeContext = useStoreContext()
const { openRegionModal } = useRegionModal()
const { storeName, storeLogo, supportEmail, serviceHours, groups, socials } = useFooterLinks()
</script>
