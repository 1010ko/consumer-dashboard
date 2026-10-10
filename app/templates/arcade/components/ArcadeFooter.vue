<template>
  <footer class="ac-footer mt-16">
    <div class="mx-auto grid max-w-[1280px] grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 tab:px-6 desk:grid-cols-[1.3fr_repeat(4,1fr)]">
      <div class="col-span-2 flex flex-col gap-3 desk:col-span-1">
        <NuxtLink :to="storeContext.path('/')" class="flex items-center gap-2 no-underline">
          <img v-if="storeLogo" :src="storeLogo" :alt="storeName" class="h-8 w-8 object-contain" />
          <UIcon v-else name="i-lucide-gem" class="size-7" />
          <span class="truncate text-base font-black uppercase tracking-wide">{{ storeName }}</span>
        </NuxtLink>
        <p class="max-w-xs text-[13px] font-semibold leading-5 opacity-80">{{ $t('arcade.tagline') }}</p>
        <a v-if="supportEmail" :href="`mailto:${supportEmail}`" class="ac-footer__link inline-flex items-center gap-1.5">
          <UIcon name="i-lucide-mail" class="size-4" />{{ supportEmail }}
        </a>
        <div v-if="socials.length" class="flex flex-wrap gap-2">
          <a
            v-for="s in socials"
            :key="s.label"
            :href="s.href"
            :title="s.label"
            target="_blank"
            rel="noopener noreferrer"
            class="flex h-9 w-9 items-center justify-center rounded-full bg-black/10 transition-colors hover:bg-black/20"
          >
            <UIcon :name="s.icon" class="size-4" />
          </a>
        </div>
      </div>

      <div v-for="group in groups" :key="group.title" class="flex flex-col gap-2">
        <div class="mb-1 text-sm font-black uppercase tracking-wide">{{ group.title }}</div>
        <component
          :is="link.to ? NuxtLink : 'button'"
          v-for="link in group.links"
          :key="link.label"
          :to="link.to"
          :type="link.to ? undefined : 'button'"
          class="ac-footer__link text-left no-underline"
          @click="link.onClick?.()"
        >
          {{ link.label }}
        </component>
      </div>
    </div>

    <div class="border-t border-black/10">
      <div class="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-4 text-xs font-semibold tab:flex-row tab:items-center tab:justify-between tab:px-6">
        <span class="opacity-75">© 2026 {{ storeName }}. {{ $t('footer.rightsReserved') }}</span>
        <button type="button" class="ac-footer__link inline-flex items-center gap-1.5 self-start tab:self-auto" @click="openRegionModal">
          <span class="text-base leading-none">{{ regionLangStore.flag }}</span>
          {{ regionLangStore.region }} · {{ regionLangStore.currentLangLabel }}
        </button>
      </div>
    </div>

    <BusinessCooperationModal
      v-if="showBusinessModal"
      :initial-type="businessModalType"
      @close="showBusinessModal = false"
    />
  </footer>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

const regionLangStore = useRegionLangStore()
const storeContext = useStoreContext()
const { openRegionModal } = useRegionModal()
const { storeName, storeLogo, supportEmail, groups, socials, showBusinessModal, businessModalType } = useFooterLinks()
</script>
