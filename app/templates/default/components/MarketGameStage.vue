<template>
  <section class="mk-stage relative overflow-hidden rounded-xl px-4 pb-6 pt-4 text-white tab:px-8 tab:pb-8 tab:pt-6">
    <div class="mk-stage__glow pointer-events-none absolute" aria-hidden="true" />

    <div class="relative flex flex-wrap items-center justify-between gap-2">
      <span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium" style="background: rgb(255 255 255 / 0.12)">
        <UIcon :name="icon" style="width: 14px; height: 14px" />
        <span>{{ tag }}</span>
      </span>
      <span
        v-if="status"
        class="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
        :style="statusTone === 'highlight'
          ? 'background: rgb(253 230 138 / 0.16); color: #fde68a'
          : 'background: rgb(255 255 255 / 0.10); color: rgb(255 255 255 / 0.72)'"
      >
        {{ status }}
      </span>
    </div>

    <div v-if="title" class="relative mt-4 text-center">
      <h2 class="text-2xl font-semibold leading-8 tab:text-[28px] tab:leading-9">{{ title }}</h2>
      <p v-if="subtitle" class="mt-1 text-sm" style="color: rgb(255 255 255 / 0.72)">{{ subtitle }}</p>
    </div>

    <div class="relative">
      <slot />
    </div>

    <div class="relative mx-auto mt-2 flex max-w-sm flex-col items-center">
      <slot name="action" />
      <p v-if="hint" class="mt-3 text-center text-[13px] leading-5" style="color: rgb(255 255 255 / 0.72)">{{ hint }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * 抽奖类活动（转盘 / 砸蛋 / 盲盒 / 九宫格）的舞台卡：深色底 + 主色柔光，白字。
 * 文案由视图翻译好传入（保持静态 i18n key，便于检索与清理）。
 */
defineProps<{
  tag: string
  icon: string
  /** 舞台内标题：页面有标题区时不传（嵌入 iframe 时才需要） */
  title?: string
  subtitle?: string
  /** 右上角次数提示 */
  status?: string
  statusTone?: 'highlight' | 'muted'
  /** 主按钮下方提示 */
  hint?: string
}>()
</script>

<style scoped>
.mk-stage {
  background: linear-gradient(160deg, #1b1531 0%, #251338 55%, #33112a 100%);
  box-shadow: 0 12px 32px rgb(22 24 29 / 0.16);
}
.mk-stage__glow {
  left: 50%;
  top: -180px;
  width: 640px;
  height: 360px;
  transform: translateX(-50%);
  border-radius: 9999px;
  background: radial-gradient(closest-side, var(--color-accent-56), transparent);
  opacity: 0.6;
}
</style>
