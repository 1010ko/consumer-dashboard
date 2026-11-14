<template>
  <div class="mk-art" aria-hidden="true">
    <!--
      默认横幅右侧插画：3dicons（CC0，https://3dicons.co）的 3D 渲染素材叠放构图。
      只用通用元素（银行卡、礼盒、火箭、星星：对应「充值更快」），不画具体游戏/品牌（商城未必卖）。
      图片地址放在 --src 里，只在平板及以上的媒体查询中设为背景图：手机端（插画隐藏）不会请求这几张图，与样式加载时序无关。
    -->
    <span class="mk-art__glow" />
    <span class="mk-art__item mk-art__card" style="--src: url(/templates/default/hero/credit-card.webp)" />
    <span class="mk-art__item mk-art__gift" style="--src: url(/templates/default/hero/gift-box.webp)" />
    <span class="mk-art__item mk-art__rocket" style="--src: url(/templates/default/hero/rocket.webp)" />
    <span class="mk-art__item mk-art__star" style="--src: url(/templates/default/hero/star.webp)" />
    <svg class="mk-art__sparkles" viewBox="0 0 420 300">
      <g fill="#ffffff">
        <path d="M392 40c2 14 6 18 20 20-14 2-18 6-20 20-2-14-6-18-20-20 14-2 18-6 20-20z" />
        <path d="M30 70c1.2 8 3.5 10.3 11.5 11.5-8 1.2-10.3 3.5-11.5 11.5-1.2-8-3.5-10.3-11.5-11.5 8-1.2 10.3-3.5 11.5-11.5z" opacity="0.85" />
        <path d="M250 8c.8 5 2.2 6.4 7.2 7.2-5 .8-6.4 2.2-7.2 7.2-.8-5-2.2-6.4-7.2-7.2 5-.8 6.4-2.2 7.2-7.2z" opacity="0.7" />
      </g>
      <circle cx="404" cy="250" r="5" fill="#ffffff" fill-opacity="0.5" />
      <circle cx="140" cy="292" r="4" fill="#ffffff" fill-opacity="0.4" />
    </svg>
  </div>
</template>

<style scoped>
/* 420×300 的构图框，按高度等比缩放；子元素全用百分比定位 */
.mk-art { position: relative; height: 100%; aspect-ratio: 420 / 300; }
.mk-art__glow {
  position: absolute;
  inset: 12% 8%;
  border-radius: 9999px;
  background: radial-gradient(closest-side, color-mix(in oklab, var(--mk-brand) 55%, transparent), transparent);
  filter: blur(18px);
}
.mk-art__item { position: absolute; aspect-ratio: 1; background: center / contain no-repeat; filter: drop-shadow(0 22px 26px rgb(0 0 0 / 0.38)); }
@media (min-width: 45rem) {
  .mk-art__item { background-image: var(--src); }
}
.mk-art__card { left: 4%; top: -6%; width: 58%; transform: rotate(-10deg); }
.mk-art__gift { left: 42%; top: 14%; width: 62%; }
.mk-art__rocket { left: -14%; top: 32%; width: 54%; }
.mk-art__star { left: 76%; top: -4%; width: 22%; transform: rotate(12deg); }
.mk-art__sparkles { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
</style>
