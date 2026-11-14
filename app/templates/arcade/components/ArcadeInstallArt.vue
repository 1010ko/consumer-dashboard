<template>
  <div class="ac-install-art" aria-hidden="true">
    <div class="ac-install-art__glow" />
    <div class="ac-install-art__phone">
      <div class="ac-install-art__notch" />
      <div class="ac-install-art__screen">
        <div class="ac-install-art__status"><span>9:41</span><span class="ac-install-art__bars" /></div>
        <div class="ac-install-art__grid">
          <span v-for="n in 7" :key="n" class="ac-install-art__app" :class="`ac-fallback--${(n * 2) % 6}`" />
          <span class="ac-install-art__app ac-install-art__app--store">
            <img v-if="logo" :src="logo" alt="" style="width: 26px; height: 26px; max-width: 26px; max-height: 26px; object-fit: contain" />
            <span v-else class="text-base font-bold">{{ initial }}</span>
            <span v-if="installed" class="ac-install-art__check"><UIcon name="i-lucide-check" style="width: 10px; height: 10px" /></span>
          </span>
        </div>
        <div class="ac-install-art__label">{{ name }}</div>
        <div class="ac-install-art__dock">
          <span v-for="n in 4" :key="n" class="ac-install-art__app ac-install-art__app--dock" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 安装页首屏插画：深紫手机主屏，本店图标（紫色）在第 8 格，已安装时带勾（纯装饰，读屏跳过）。 */
const props = defineProps<{ name: string, logo?: string, installed?: boolean }>()
const initial = computed(() => Array.from((props.name || '?').trim())[0]?.toUpperCase() || '?')
</script>

<style scoped>
.ac-install-art { position: relative; display: flex; justify-content: center; align-items: flex-end; height: 100%; min-height: 260px; padding-top: 28px; }
.ac-install-art__glow { position: absolute; left: 50%; bottom: -40px; width: 340px; height: 340px; transform: translateX(-50%); border-radius: 9999px; background: radial-gradient(circle, rgb(98 66 252 / 0.45), transparent 68%); }
.ac-install-art__phone {
  position: relative;
  width: 200px;
  height: 300px;
  margin-bottom: -60px;
  border-radius: 34px;
  background: #120016;
  padding: 9px;
  box-shadow: 0 24px 48px rgb(0 0 0 / 0.45), inset 0 0 0 1px rgb(255 255 255 / 0.14);
}
.ac-install-art__notch { position: absolute; left: 50%; top: 15px; z-index: 1; width: 64px; height: 18px; transform: translateX(-50%); border-radius: 9999px; background: #120016; }
.ac-install-art__screen { display: flex; height: 100%; flex-direction: column; border-radius: 26px; background: linear-gradient(180deg, #3c1f42 0%, #280031 100%); padding: 14px 16px 0; }
.ac-install-art__status { display: flex; justify-content: space-between; padding: 0 6px; font-size: 10px; font-weight: 600; color: #f7edfa; }
.ac-install-art__bars { width: 22px; height: 8px; border-radius: 2px; background: #f7edfa; opacity: 0.8; }
.ac-install-art__grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px 10px; margin-top: 26px; }
.ac-install-art__app { position: relative; display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border-radius: 10px; background: linear-gradient(135deg, var(--ac-fb-from), var(--ac-fb-to)); opacity: 0.75; }
.ac-install-art__app--store { opacity: 1; background: var(--color-accent); color: #fff; box-shadow: 0 0 0 2px #fff, 0 6px 16px rgb(98 66 252 / 0.6); animation: ac-install-pop 600ms cubic-bezier(0.23, 1, 0.32, 1) 200ms backwards; }
.ac-install-art__check { position: absolute; right: -5px; top: -5px; display: flex; width: 16px; height: 16px; align-items: center; justify-content: center; border-radius: 9999px; background: #16a34a; color: #fff; box-shadow: 0 0 0 2px #280031; }
.ac-install-art__label { margin-top: 6px; margin-left: auto; width: 25%; overflow: hidden; text-align: center; font-size: 9px; color: #f7edfa; white-space: nowrap; text-overflow: ellipsis; }
.ac-install-art__dock { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: auto; margin-bottom: 70px; border-radius: 16px; background: rgb(255 255 255 / 0.1); padding: 8px; }
.ac-install-art__app--dock { opacity: 1; background: rgb(255 255 255 / 0.12); }
@keyframes ac-install-pop { from { opacity: 0; transform: scale(0.6); } }
@media (prefers-reduced-motion: reduce) {
  .ac-install-art__app--store { animation: ac-install-fade 400ms ease 200ms backwards; }
}
@keyframes ac-install-fade { from { opacity: 0; } }
</style>
