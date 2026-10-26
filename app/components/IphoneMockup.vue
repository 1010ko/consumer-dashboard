<template>
  <div class="install-art">
    <div class="install-art__scene" aria-hidden="true">
      <div class="install-art__gift"><UIcon name="i-lucide-gift" /></div>
      <div class="install-art__ring"><UIcon name="i-lucide-arrow-up-right" /></div>
      <div class="install-art__phone">
        <div class="install-art__screen">
          <img
            :src="locale === 'en-US' ? '/images/install/app-home-en.webp' : '/images/install/app-home-zh.webp'"
            width="390"
            height="420"
            alt=""
            class="install-art__screenshot"
          />
        </div>
        <img src="/images/install/iphone-16-pro-max.png" alt="" width="388" height="800" class="install-art__frame" />
      </div>
    </div>
    <component
      :is="installed ? NuxtLink : 'button'"
      :to="installed ? storeContext.path('/') : undefined"
      :type="installed ? undefined : 'button'"
      :disabled="!installed && pending"
      class="install-art__card"
      @click="!installed && emit('install')"
    >
      <img :src="storeLogo || '/logo.svg'" :alt="storeName" width="36" height="36" style="width: 36px; height: 36px; max-width: 36px; max-height: 36px; object-fit: contain;" class="install-art__app-icon rounded-lg object-contain" />
      <span class="install-art__card-copy">
        <span>{{ $t(installed ? 'install.ctaInstalled' : 'install.navLabel') }}</span>
        <span class="install-art__platforms" aria-hidden="true">
          <UIcon name="i-simple-icons-apple" />
          <UIcon name="i-simple-icons-android" />
          <UIcon name="i-lucide-monitor" />
        </span>
      </span>
      <UIcon name="i-lucide-arrow-right" class="install-art__arrow" />
    </component>
    <p class="install-art__caption">{{ $t('install.visualCaption', { name: storeContext.storeName.value }) }}</p>
  </div>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

const storeContext = useStoreContext()
const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')
const storeName = computed(() => storeContext.storeName.value || storeContext.store.value?.storeName || 'Store')

defineProps<{ installed?: boolean; pending?: boolean }>()
const emit = defineEmits<{ install: [] }>()
const { locale } = useI18n()
</script>

<style scoped>
.install-art { position: relative; align-self: stretch; min-height: 300px; isolation: isolate; }
.install-art__scene { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(#000 76%, transparent); }
.install-art__phone {
  position: absolute;
  top: 24px;
  left: 50%;
  width: 234px;
  aspect-ratio: 388 / 800;
  transform: translateX(-45%) perspective(900px) rotateY(-16deg) rotateZ(13deg);
  filter: drop-shadow(6px 12px 3px rgb(0 0 0 / 0.45));
}
.install-art__screen {
  position: absolute;
  inset: 1.1% 2.6%;
  overflow: hidden;
  border-radius: 36px;
  background: #08090a;
}
.install-art__screenshot { position: absolute; top: 7%; left: 0; width: 100%; height: auto; }
.install-art__frame { position: absolute; inset: 0; width: 100%; height: 100%; }
.install-art__gift {
  position: absolute;
  top: 60px;
  left: 8%;
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border-radius: 14px;
  border: 1px solid #91824c;
  color: #dfd39b;
  background: linear-gradient(145deg, #666243, #2f321e);
  box-shadow: 4px 6px 0 #272b19, 12px 18px 20px rgb(0 0 0 / 0.24);
  transform: rotate(-25deg) skewY(8deg);
}
.install-art__gift :deep(.iconify) { width: 28px; height: 28px; }
.install-art__ring {
  position: absolute;
  right: 6%;
  bottom: 38px;
  display: grid;
  place-items: center;
  width: 86px;
  height: 86px;
  border: 8px solid #373a2a;
  border-radius: 50%;
  color: var(--color-accent);
  background: #141810;
  box-shadow: inset 2px 2px 3px #717353, 3px 5px 0 #11140e;
  transform: rotate(-24deg) skewX(-12deg) scaleY(0.8);
}
.install-art__ring :deep(.iconify) { width: 46px; height: 46px; }
.install-art__card {
  position: absolute;
  z-index: 1;
  left: 42%;
  bottom: 54px;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 280px;
  padding: 10px 14px 10px 10px;
  border: 1px solid #c6b86d;
  border-radius: 13px;
  background: linear-gradient(125deg, #464a24, #181c13 85%);
  box-shadow: inset 0 0 0 2px rgb(211 201 132 / 0.13), 2px 5px 0 #11170e, 0 16px 20px rgb(0 0 0 / 0.3);
  color: #fff;
  transform: translateX(-50%) perspective(800px) rotateY(-12deg) rotateZ(2deg) skewX(-8deg);
  cursor: pointer;
  text-decoration: none;
  text-align: left;
  transition: border-color 150ms, background-color 150ms;
}
.install-art__card:hover { border-color: var(--color-accent); }
.install-art__card:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 5px; }
.install-art__card:disabled { cursor: wait; opacity: 0.65; }
.install-art__app-icon { width: 36px; height: 36px; object-fit: contain; }
.install-art__card-copy { flex: 1; min-width: 0; font-size: 13px; line-height: 1.4; font-weight: 700; }
.install-art__platforms { display: flex; gap: 9px; margin-top: 6px; color: #aeb494; }
.install-art__platforms :deep(.iconify) { width: 13px; height: 13px; }
.install-art__card :deep(.install-art__arrow) { width: 19px; height: 19px; color: #aeb494; }
.install-art__caption { position: absolute; z-index: 1; bottom: 12px; right: 22px; margin: 0; color: rgb(242 238 202 / 0.65); font-size: 9px; line-height: 1.5; }
@media (min-width: 720px) and (max-width: 1100px) {
  .install-art__phone { width: 218px; }
  .install-art__card { width: 240px; left: 46%; }
  .install-art__gift { left: 1%; }
  .install-art__ring { right: -14px; }
}
@media (max-width: 719px) {
  .install-art { min-height: 264px; }
  .install-art__phone { top: 14px; width: 220px; }
  .install-art__card { width: min(280px, 82%); bottom: 44px; left: 45%; }
  .install-art__gift { top: 45px; }
}
@media (prefers-reduced-motion: reduce) {
  .install-art__card { transition: none; }
}
</style>
