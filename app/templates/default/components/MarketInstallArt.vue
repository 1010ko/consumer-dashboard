<template>
  <div class="mk-install-art" aria-hidden="true">
    <div class="mk-install-art__glow" />
    <div class="mk-install-art__phone">
      <div class="mk-install-art__notch" />
      <div class="mk-install-art__screen">
        <div class="mk-install-art__status"><span>9:41</span><span class="mk-install-art__bars" /></div>
        <div class="mk-install-art__grid">
          <span v-for="n in 7" :key="n" class="mk-install-art__app" :class="`mk-fallback--${(n * 2) % 6}`" />
          <!-- 本店图标：渐变底 + 店铺首字，已安装时带勾 -->
          <span class="mk-install-art__app mk-install-art__app--store">
            <img v-if="logo" :src="logo" alt="" style="width: 26px; height: 26px; max-width: 26px; max-height: 26px; object-fit: contain" />
            <span v-else class="text-base font-bold">{{ initial }}</span>
            <span v-if="installed" class="mk-install-art__check"><UIcon name="i-lucide-check" style="width: 10px; height: 10px" /></span>
          </span>
        </div>
        <div class="mk-install-art__label">{{ name }}</div>
        <div class="mk-install-art__dock">
          <span v-for="n in 4" :key="n" class="mk-install-art__app mk-install-art__app--dock" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 安装页首屏插画：浅色手机主屏，本店图标在第 8 格（纯装饰，读屏跳过）。 */
const props = defineProps<{ name: string, logo?: string, installed?: boolean }>()
const initial = computed(() => (props.name || '?').trim().charAt(0).toUpperCase())
</script>

<style scoped>
.mk-install-art { position: relative; display: flex; justify-content: center; align-items: flex-end; height: 100%; min-height: 260px; padding-top: 28px; }
.mk-install-art__glow { position: absolute; left: 50%; bottom: -40px; width: 320px; height: 320px; transform: translateX(-50%); border-radius: 9999px; background: radial-gradient(circle, var(--mk-glow), transparent 68%); }
.mk-install-art__phone {
  position: relative;
  width: 200px;
  height: 300px;
  margin-bottom: -60px;
  border-radius: 34px;
  background: #16181d;
  padding: 9px;
  box-shadow: 0 24px 48px rgb(22 24 29 / 0.18), inset 0 0 0 1px rgb(255 255 255 / 0.12);
}
.mk-install-art__notch { position: absolute; left: 50%; top: 15px; z-index: 1; width: 64px; height: 18px; transform: translateX(-50%); border-radius: 9999px; background: #16181d; }
.mk-install-art__screen { display: flex; height: 100%; flex-direction: column; border-radius: 26px; background: linear-gradient(180deg, #f5f3ff 0%, #fff7ed 100%); padding: 14px 16px 0; }
.mk-install-art__status { display: flex; justify-content: space-between; font-size: 10px; font-weight: 600; color: #16181d; padding: 0 6px; }
.mk-install-art__bars { width: 22px; height: 8px; border-radius: 2px; background: #16181d; opacity: 0.8; }
.mk-install-art__grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px 10px; margin-top: 26px; }
.mk-install-art__app { position: relative; display: flex; align-items: center; justify-content: center; aspect-ratio: 1; border-radius: 10px; background: linear-gradient(135deg, var(--mk-fb-from), var(--mk-fb-to)); }
.mk-install-art__app--store { background: var(--mk-grad); color: var(--mk-on-brand); box-shadow: 0 6px 14px var(--mk-glow); animation: mk-install-pop 600ms var(--mk-ease-out) 200ms backwards; }
.mk-install-art__check { position: absolute; right: -4px; top: -4px; display: flex; width: 16px; height: 16px; align-items: center; justify-content: center; border-radius: 9999px; background: #15803d; color: #fff; box-shadow: 0 0 0 2px #fff; }
.mk-install-art__label { margin-top: 6px; margin-left: auto; width: 25%; overflow: hidden; text-align: center; font-size: 9px; color: #16181d; white-space: nowrap; text-overflow: ellipsis; }
.mk-install-art__dock { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: auto; margin-bottom: 70px; border-radius: 16px; background: rgb(255 255 255 / 0.7); padding: 8px; }
.mk-install-art__app--dock { background: rgb(22 24 29 / 0.08); }
@keyframes mk-install-pop { from { opacity: 0; transform: scale(0.6); } }
@media (prefers-reduced-motion: reduce) { .mk-install-art__app--store { animation-name: mk-fade; } }
</style>
