<template>
  <footer class="mt-10 border-t border-n8 pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+24px)] pt-8 tab:mt-12 tab:pb-6 tab:pt-10">
    <div class="container-x flex flex-col gap-8">
      <!-- Top: brand + link groups -->
      <div class="grid grid-cols-2 gap-x-4 gap-y-8 tab:grid-cols-3 tab:gap-8 desk:grid-cols-[1.5fr_repeat(5,1fr)]">
        <div class="col-span-2 flex flex-col gap-4 tab:col-span-1">
          <NuxtLink to="/" class="flex items-center gap-2 no-underline">
            <img src="/logo.svg" alt="Giftumo" width="32" height="32" style="width: 32px; height: 32px; max-width: 32px; max-height: 32px; object-fit: contain;" class="h-8 w-8 object-contain" />
            <span class="text-[17px] font-extrabold tracking-tighter text-white">Giftumo</span>
          </NuxtLink>
          <p class="max-w-xs text-sm font-semibold leading-5 text-n56">{{ $t('footer.tagline') }}</p>
          <ul class="flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold text-n72">
            <li class="flex items-center gap-1.5"><UIcon name="i-lucide-shield-check" class="size-4 text-accent" />{{ $t('footer.secure') }}</li>
            <li class="flex items-center gap-1.5"><UIcon name="i-lucide-zap" class="size-4 text-accent" />{{ $t('footer.instant') }}</li>
            <li class="flex items-center gap-1.5"><UIcon name="i-lucide-headset" class="size-4 text-accent" />{{ $t('footer.support247') }}</li>
          </ul>
        </div>

        <div v-for="group in groups" :key="group.title" class="flex flex-col gap-2">
          <h4 class="text-sm font-bold text-white">{{ group.title }}</h4>
          <ul class="flex flex-col">
            <li v-for="link in group.links" :key="link.label">
              <component
                :is="link.to ? NuxtLink : 'button'"
                :to="link.to"
                class="block py-2 text-left text-sm font-bold text-n56 no-underline transition-colors hover:text-accent"
                @click="link.onClick?.()"
              >
                {{ link.label }}
              </component>
            </li>
          </ul>
        </div>

        <div class="flex flex-col gap-2">
          <h4 class="text-sm font-bold text-white">{{ $t('footer.contact') }}</h4>
          <div class="flex flex-col gap-1 text-sm font-bold text-n56">
            <div class="py-1">
              <div class="text-[11px] font-bold text-n32">{{ $t('footer.email') }}</div>
              <a href="mailto:support@giftumo.com" class="text-n72 no-underline hover:text-accent">support@giftumo.com</a>
            </div>
            <div class="py-1">
              <div class="text-[11px] font-bold text-n32">{{ $t('footer.hours') }}</div>
              <div class="text-n72">{{ $t('footer.hoursVal') }}</div>
            </div>
          </div>
          <div class="mt-2 flex gap-2">
            <a v-for="s in socials" :key="s.label" :href="s.href" target="_blank" rel="noopener" class="btn btn--tonal btn--icon h-9 w-9 rounded-lg" :title="s.label">
              <UIcon :name="s.icon" class="size-4" />
            </a>
          </div>
        </div>
      </div>

      <div class="divider" />

      <!-- Bottom -->
      <div class="flex flex-col-reverse items-start justify-between gap-4 tab:flex-row tab:items-center">
        <div class="text-xs font-semibold text-n56">{{ $t('footer.copyright') }}</div>
        <div class="flex flex-wrap items-center gap-2">
          <button class="btn btn--tonal btn--sm gap-2" @click="showRegionModal = true">
            <UIcon name="i-lucide-globe" class="size-3.5" />
            {{ regionLangStore.flag }} {{ regionLangStore.region }} · {{ regionLangStore.lang === 'en-US' ? 'English' : '简体中文' }}
          </button>
        </div>
      </div>
    </div>

    <RegionLangModal
      v-if="showRegionModal"
      :current-region="regionLangStore.region"
      :current-lang="regionLangStore.lang"
      @close="showRegionModal = false"
      @confirm="onRegionConfirm"
    />

    <BusinessCooperationModal
      v-if="showBusinessModal"
      :initial-type="businessModalType"
      @close="showBusinessModal = false"
    />
  </footer>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'
import type { CooperationType } from '~/components/BusinessCooperationModal.vue'

const { t, setLocale } = useI18n()
const regionLangStore = useRegionLangStore()
const { supportOpen } = useSidebar()
const showRegionModal = ref(false)
const showBusinessModal = ref(false)
const businessModalType = ref<CooperationType>('supply')

function openBusinessModal(type: CooperationType) {
  businessModalType.value = type
  showBusinessModal.value = true
}

const groups = computed(() => [
  {
    title: t('nav.shop'),
    links: [
      { label: t('footer.allProducts'), to: '/products' },
      { label: t('footer.gameTopup'), to: '/products?category=game' },
      { label: t('footer.giftCards'), to: '/products?category=gift-card' },
      { label: t('footer.streaming'), to: '/products?category=video' },
    ],
  },
  {
    title: t('footer.help'),
    links: [
      { label: t('footer.faq'), to: '/customer-service' },
      { label: t('footer.orderTracking'), to: '/orders' },
      { label: t('footer.afterSale'), to: '/after-sale' },
      { label: t('footer.liveChat'), onClick: () => { supportOpen.value = true } },
    ],
  },
  {
    title: t('footer.businessCooperation'),
    links: [
      { label: t('footer.supplyCooperation'), onClick: () => openBusinessModal('supply') },
      { label: t('footer.businessAgent'), onClick: () => openBusinessModal('agent') },
      { label: t('footer.enterpriseCooperation'), onClick: () => openBusinessModal('enterprise') },
    ],
  },
  {
    title: t('footer.legal'),
    links: [
      { label: t('footer.termsOfUse'), to: '/customer-service?doc=terms' },
      { label: t('footer.privacyPolicy'), to: '/customer-service?doc=privacy' },
      { label: t('footer.refundPolicy'), to: '/customer-service?doc=refund' },
      { label: t('footer.cookiePolicy'), to: '/customer-service?doc=cookie' },
    ],
  },
])

const socials = [
  { label: 'X', href: 'https://x.com/giftimomi', icon: 'i-simple-icons-x' },
  // { label: 'Telegram', href: 'https://t.me/FuloMax', icon: 'i-simple-icons-telegram' },
  // { label: 'Discord', href: 'https://discord.gg/FuloMax', icon: 'i-simple-icons-discord' },
  { label: 'Facebook', href: 'https://www.facebook.com/share/1GrU5ouqLe/?mibextid=wwXIfr', icon: 'i-simple-icons-facebook' },
  { label: 'Instagram', href: 'https://www.instagram.com/gift.umo?stkn=bGJlNmF3ZnFqY3Rt&utm_source=qr', icon: 'i-simple-icons-instagram' },
]

async function onRegionConfirm(data: { region: string; flag: string; lang: string }) {
  regionLangStore.setRegionAndLang(data)
  showRegionModal.value = false
  try { await setLocale(data.lang as any) } catch (e) { console.error('Failed to set locale', e) }
  try {
    const { refreshAll } = useAppShell()
    await Promise.all([
      refreshNuxtData(),
      refreshAll().catch(() => {}),
    ])
  } catch {}
}
</script>
