<template>
  <!--
    iPhone 14 Pro mock-up.
    Frame CSS adapted from devices.css (MIT, © picturepan2) — only the 14 Pro rules are vendored.
    The screen is a hand-rendered iOS home screen with our app icon installed.
  -->
  <div class="phone" :style="{ '--s': scale }" aria-hidden="true">
    <div class="device device-iphone-14-pro" :class="{ 'phone--float': float }">
      <div class="device-frame">
        <div class="device-screen">
          <!-- Wallpaper -->
          <div class="screen-wallpaper" />

          <!-- Status bar -->
          <div class="absolute inset-x-0 top-0 flex h-[54px] items-end justify-between px-[38px] pb-[6px] text-[17px] font-semibold tracking-tight text-white">
            <span class="tabular-nums">{{ clock }}</span>
            <span class="flex items-center gap-[6px]">
              <UIcon name="i-lucide-signal" class="size-[17px]" />
              <UIcon name="i-lucide-wifi" class="size-[17px]" />
              <span class="relative ml-[2px] h-[12px] w-[25px] rounded-[4px] border-[1.5px] border-white/90">
                <span class="absolute inset-[1.5px] right-[3px] rounded-[2px] bg-white" />
                <span class="absolute -right-[3.5px] top-[3px] h-[5px] w-[1.5px] rounded-r-[1px] bg-white/70" />
              </span>
            </span>
          </div>

          <div class="absolute inset-x-0 bottom-0 top-[70px] flex flex-col px-[27px]">
            <!-- Clock / date widget (2×1) -->
            <div class="mb-[22px] grid grid-cols-4 gap-[25px]">
              <div class="col-span-2 flex h-[60px] items-center gap-3 rounded-[18px] bg-white/10 px-4 backdrop-blur-md ring-1 ring-inset ring-white/10">
                <div>
                  <div class="text-[11px] font-bold uppercase tracking-wide text-red-400">{{ weekday }}</div>
                  <div class="text-[26px] font-bold leading-none text-white tabular-nums">{{ day }}</div>
                </div>
                <div class="ml-auto flex flex-col items-end gap-[3px]">
                  <div class="text-[12px] font-semibold text-white/85">{{ monthLabel }}</div>
                  <div class="flex gap-[3px]">
                    <span v-for="n in 5" :key="n" class="h-[5px] w-[9px] rounded-[2px]" :class="n === 3 ? 'bg-red-400' : 'bg-white/20'" />
                  </div>
                </div>
              </div>
              <div class="col-span-2 flex h-[60px] items-center justify-between rounded-[18px] bg-gradient-to-br from-sky-400 to-blue-600 px-4 text-white ring-1 ring-inset ring-white/15">
                <div>
                  <div class="text-[11px] font-semibold opacity-90">Hong Kong</div>
                  <div class="text-[24px] font-bold leading-none tabular-nums">29°</div>
                </div>
                <UIcon name="i-lucide-cloud-sun" class="size-8 opacity-95" />
              </div>
            </div>

            <!-- App grid -->
            <div class="grid grid-cols-4 gap-x-[25px] gap-y-[18px]">
              <div v-for="app in apps" :key="app.label" class="flex flex-col items-center gap-[6px]">
                <div
                  class="relative flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-[14px] shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                  :class="[app.bg, app.hero ? 'ring-2 ring-accent ring-offset-2 ring-offset-transparent shadow-[0_0_0_6px_rgba(245,228,74,0.18),0_10px_30px_rgba(245,228,74,0.35)]' : '']"
                >
                  <img v-if="app.img" :src="app.img" alt="" class="h-full w-full object-cover" />
                  <UIcon v-else-if="app.icon" :name="app.icon" class="size-[30px] text-white drop-shadow" />
                  <span v-if="app.hero" class="pointer-events-none absolute inset-0 rounded-[14px] bg-gradient-to-b from-white/25 to-transparent" />
                </div>
                <span class="flex items-center gap-[3px] text-[11px] font-medium leading-[13px] tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">
                  <span v-if="app.hero" class="inline-block size-[6px] rounded-full bg-sky-400" />
                  {{ app.label }}
                </span>
              </div>
            </div>

            <!-- Page dots -->
            <div class="mt-auto mb-[14px] flex justify-center gap-[7px]">
              <span class="size-[7px] rounded-full bg-white" />
              <span class="size-[7px] rounded-full bg-white/35" />
              <span class="size-[7px] rounded-full bg-white/35" />
            </div>

            <!-- Dock -->
            <div class="mb-[14px] grid grid-cols-4 gap-[25px] rounded-[32px] bg-white/15 px-[14px] py-[14px] backdrop-blur-xl ring-1 ring-inset ring-white/10">
              <div v-for="d in dock" :key="d.label" class="flex h-[60px] w-[60px] items-center justify-center rounded-[14px] shadow-[0_2px_6px_rgba(0,0,0,0.35)]" :class="d.bg">
                <UIcon :name="d.icon" class="size-[30px] text-white drop-shadow" />
              </div>
            </div>

            <!-- Home indicator -->
            <div class="mx-auto mb-[8px] h-[5px] w-[140px] rounded-full bg-white/90" />
          </div>

          <!-- Glass glare -->
          <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0.03)_28%,transparent_45%)]" />
        </div>
      </div>
      <div class="device-stripe" />
      <div class="device-header" />
      <div class="device-sensors" />
      <div class="device-btns" />
      <div class="device-power" />
      <div class="device-home" />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  /** Render scale of the 428×868 frame */
  scale?: number
  /** Gentle floating motion */
  float?: boolean
}>(), { scale: 0.68, float: true })

const { locale } = useI18n()

const now = new Date()
const clock = '9:41'
const day = now.getDate()
const weekday = computed(() => now.toLocaleDateString(locale.value, { weekday: 'short' }))
const monthLabel = computed(() => now.toLocaleDateString(locale.value, { month: 'long' }))

const apps = [
  { label: 'Messages', icon: 'i-lucide-message-circle', bg: 'bg-gradient-to-b from-[#5ef17a] to-[#1fb946]' },
  { label: 'Mail', icon: 'i-lucide-mail', bg: 'bg-gradient-to-b from-[#6fd0ff] to-[#1a7bff]' },
  { label: 'Photos', icon: 'i-lucide-image', bg: 'bg-[conic-gradient(from_180deg,#ff6b6b,#ffd166,#06d6a0,#4cc9f0,#c77dff,#ff6b6b)]' },
  { label: 'Camera', icon: 'i-lucide-camera', bg: 'bg-gradient-to-b from-[#8e8e93] to-[#3a3a3c]' },
  { label: 'FuloMax', img: '/icons/icon-192.png', bg: 'bg-ink', hero: true },
  { label: 'Steam', img: '/images/prod-card-steam.svg', bg: 'bg-ink' },
  { label: 'MLBB', img: '/images/prod-game-mlbb.svg', bg: 'bg-ink' },
  { label: 'Genshin', img: '/images/prod-game-genshin.svg', bg: 'bg-ink' },
  { label: 'Maps', icon: 'i-lucide-map', bg: 'bg-gradient-to-b from-[#7ee787] to-[#2d9cdb]' },
  { label: 'Wallet', icon: 'i-lucide-wallet', bg: 'bg-gradient-to-b from-[#3a3a3c] to-[#111]' },
  { label: 'Notes', icon: 'i-lucide-notebook-pen', bg: 'bg-gradient-to-b from-[#ffe27a] to-[#f6c531]' },
  { label: 'Settings', icon: 'i-lucide-settings', bg: 'bg-gradient-to-b from-[#9d9da3] to-[#5c5c61]' },
  { label: 'PUBG', img: '/images/prod-game-pubg.svg', bg: 'bg-ink' },
  { label: 'Netflix', img: '/images/prod-category-video.svg', bg: 'bg-ink' },
  { label: 'Weather', icon: 'i-lucide-cloud-sun', bg: 'bg-gradient-to-b from-[#63b3ff] to-[#1f5fd6]' },
  { label: 'Clock', icon: 'i-lucide-clock', bg: 'bg-gradient-to-b from-[#2c2c2e] to-[#0d0d0f]' },
]

const dock = [
  { label: 'Phone', icon: 'i-lucide-phone', bg: 'bg-gradient-to-b from-[#5ef17a] to-[#1fb946]' },
  { label: 'Browser', icon: 'i-lucide-compass', bg: 'bg-gradient-to-b from-[#6fd0ff] to-[#1a7bff]' },
  { label: 'Music', icon: 'i-lucide-music', bg: 'bg-gradient-to-b from-[#ff6a88] to-[#f0284a]' },
  { label: 'Store', icon: 'i-lucide-layers', bg: 'bg-gradient-to-b from-[#4facfe] to-[#1d6cf2]' },
]
</script>

<style scoped>
/* Scaled box that reserves the frame's real footprint */
.phone {
  width: calc(428px * var(--s));
  height: calc(868px * var(--s));
}
.device {
  position: relative;
  z-index: 1;
  transform: scale(var(--s));
  transform-origin: top left;
}
.device .device-frame { z-index: 1; }
.device .device-screen { background-color: #000; position: relative; overflow: hidden; }

/* devices.css — iPhone 14 Pro (MIT) */
.device-iphone-14-pro { height: 868px; width: 428px; }
.device-iphone-14-pro .device-frame {
  background: #010101;
  border: 1px solid #1b1721;
  border-radius: 68px;
  box-shadow: inset 0 0 4px 2px #c0b7cd, inset 0 0 0 6px #342c3f, 0 40px 80px -20px rgba(0, 0, 0, 0.7);
  height: 868px;
  padding: 19px;
  width: 428px;
}
.device-iphone-14-pro .device-screen { border-radius: 49px; height: 830px; width: 390px; }
.device-iphone-14-pro .device-stripe::after,
.device-iphone-14-pro .device-stripe::before {
  border: solid rgba(1, 1, 1, 0.25); border-width: 0 7px; content: ""; height: 7px; left: 0; position: absolute; width: 100%; z-index: 9;
}
.device-iphone-14-pro .device-stripe::after { top: 85px; }
.device-iphone-14-pro .device-stripe::before { bottom: 85px; }
.device-iphone-14-pro .device-header {
  background: #010101; border-radius: 20px; height: 35px; left: 50%; margin-left: -60px; position: absolute; top: 29px; width: 120px; z-index: 5;
}
.device-iphone-14-pro .device-sensors::after,
.device-iphone-14-pro .device-sensors::before { content: ""; position: absolute; z-index: 6; }
.device-iphone-14-pro .device-sensors::after { background: #010101; border-radius: 17px; height: 33px; left: 50%; margin-left: -60px; top: 30px; width: 74px; }
.device-iphone-14-pro .device-sensors::before {
  background: radial-gradient(farthest-corner at 20% 20%, #6074bf 0, transparent 40%), radial-gradient(farthest-corner at 80% 80%, #513785 0, #24555e 20%, transparent 50%);
  border-radius: 50%; box-shadow: 0 0 1px 1px rgba(255, 255, 255, 0.05); height: 9px; left: 50%; margin-left: 36px; top: 42px; width: 9px;
}
.device-iphone-14-pro .device-btns { background: #1b1721; border-radius: 2px; height: 32px; left: -2px; position: absolute; top: 115px; width: 3px; }
.device-iphone-14-pro .device-btns::after,
.device-iphone-14-pro .device-btns::before { background: #1b1721; border-radius: 2px; content: ""; height: 62px; left: 0; position: absolute; width: 3px; }
.device-iphone-14-pro .device-btns::after { top: 60px; }
.device-iphone-14-pro .device-btns::before { top: 140px; }
.device-iphone-14-pro .device-power { background: #1b1721; border-radius: 2px; height: 100px; position: absolute; right: -2px; top: 200px; width: 3px; }
.device-iphone-14-pro .device-home::after,
.device-iphone-14-pro .device-home::before {
  border: solid rgba(1, 1, 1, 0.25); border-width: 6px 0; content: ""; height: 6px; position: absolute; width: 6px; z-index: 9;
}
.device-iphone-14-pro .device-home::after { right: 86px; top: 0; }
.device-iphone-14-pro .device-home::before { bottom: 0; left: 86px; }

/* iOS-style dark wallpaper with a brand-yellow bloom */
.screen-wallpaper {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(120% 70% at 85% 0%, rgba(245, 228, 74, 0.45) 0%, rgba(245, 228, 74, 0) 55%),
    radial-gradient(90% 60% at 10% 100%, rgba(246, 181, 53, 0.35) 0%, rgba(246, 181, 53, 0) 60%),
    radial-gradient(70% 50% at 50% 55%, rgba(108, 123, 254, 0.18) 0%, transparent 70%),
    linear-gradient(180deg, #17151c 0%, #0b0b10 60%, #050507 100%);
}

/* Gentle float */
.phone--float { animation: phone-float 7s ease-in-out infinite; }
@keyframes phone-float {
  0%, 100% { transform: scale(var(--s)) translateY(0); }
  50% { transform: scale(var(--s)) translateY(-10px); }
}
@media (prefers-reduced-motion: reduce) {
  .phone--float { animation: none; }
}
</style>
