<template>
  <div ref="root" class="relative min-h-44 overflow-hidden rounded-xl bg-n8 select-none">
    <div class="flex min-h-44 items-center justify-center p-4" :aria-hidden="!revealed">
      <slot />
    </div>
    <canvas
      ref="canvas"
      role="img"
      :aria-label="$t('activity.scratchAria')"
      class="absolute inset-0 h-full w-full cursor-pointer touch-none transition-opacity duration-500"
      :class="{ 'pointer-events-none opacity-0': revealed }"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    />
  </div>
</template>

<script setup lang="ts">
import { clearedRatio } from '~/utils/grant-claim'

/**
 * 刮刮卡涂层：触摸/鼠标擦除。第一次落笔发 start（父组件并行发领取），擦除 ≥50% 发 reveal。
 * revealed 由父组件在「请求揭晓且回执已到」时置真，涂层淡出；resetKey 变化 = 领取失败，重画涂层。
 */
const props = defineProps<{ revealed: boolean, resetKey: number }>()
const emit = defineEmits<{ start: [], reveal: [] }>()
const { t } = useI18n()

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let started = false
let revealEmitted = false
let drawing = false
let last: { x: number, y: number } | null = null
let moves = 0
const BRUSH = 36

function paint() {
  const el = canvas.value
  if (!el || !root.value) return
  const rect = root.value.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  el.width = Math.round(rect.width * dpr)
  el.height = Math.round(rect.height * dpr)
  ctx = el.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.globalCompositeOperation = 'source-over'
  const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height)
  gradient.addColorStop(0, '#8e929b')
  gradient.addColorStop(0.5, '#c9ccd2')
  gradient.addColorStop(1, '#8e929b')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, rect.width, rect.height)
  ctx.fillStyle = '#3a3d44'
  ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(t('activity.scratchHint'), rect.width / 2, rect.height / 2)
  started = false
  revealEmitted = false
  drawing = false
  last = null
}

function point(e: PointerEvent) {
  const rect = canvas.value!.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function erase(from: { x: number, y: number }, to: { x: number, y: number }) {
  if (!ctx) return
  ctx.globalCompositeOperation = 'destination-out'
  ctx.lineWidth = BRUSH
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
}

function checkRatio() {
  const el = canvas.value
  if (!ctx || !el || revealEmitted) return
  // 隔 16 个像素取样，够判断一半且不卡
  if (clearedRatio(ctx.getImageData(0, 0, el.width, el.height).data, 16) >= 0.5) {
    revealEmitted = true
    emit('reveal')
  }
}

function onDown(e: PointerEvent) {
  if (props.revealed) return
  canvas.value?.setPointerCapture(e.pointerId)
  drawing = true
  last = point(e)
  erase(last, last)
  if (!started) {
    started = true
    emit('start')
  }
}

function onMove(e: PointerEvent) {
  if (!drawing || !last) return
  const p = point(e)
  erase(last, p)
  last = p
  if (++moves % 8 === 0) checkRatio()
}

function onUp() {
  if (!drawing) return
  drawing = false
  last = null
  checkRatio()
}

onMounted(paint)
watch(() => props.resetKey, () => nextTick(paint))
</script>
