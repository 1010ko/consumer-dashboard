<template>
  <UModal
    v-model:open="isOpen"
    :ui="{
      content: 'max-w-sm',
    }"
  >
    <template #body>
      <!-- Header section -->
      <div class="relative px-6 pt-6 pb-4 text-center border-b border-white/8 bg-linear-to-b from-gold-400/8 to-transparent">
        <button
          class="absolute top-4 right-4 w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
          @click="isOpen = false"
        >
          <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
        </button>
        <div class="w-18 h-18 mx-auto mb-4 bg-linear-to-br from-gold-400/20 to-gold-500/10 border-2 border-gold-400/30 rounded-[22px] flex items-center justify-center text-4xl">
          💬
        </div>
        <div class="text-[22px] font-black text-white mb-1.5">{{ $t('modal.contactService') }}</div>
        <div class="text-sm text-zinc-400">{{ $t('modal.serviceDesc') }}</div>
      </div>


      <div class="px-6 py-5 flex flex-col gap-3">
        <a
          href="https://twitter.com/FuloMax"
          target="_blank"
          class="flex items-center gap-3.5 p-4 bg-white/3 border border-white/6 rounded-2xl hover:bg-gold-400/8 hover:border-gold-400/20 transition-all duration-250 no-underline hover:translate-x-1"
        >
          <div class="w-11 h-11 rounded-xl flex items-center justify-center text-xl bg-blue-400 shrink-0 font-bold text-white">
            𝕏
          </div>
          <div class="flex-1">
            <div class="text-[15px] font-bold text-white mb-0.5">Twitter / X</div>
            <div class="text-xs text-zinc-400">@FuloMax - {{ $t('modal.quickResponse') }}</div>
          </div>
          <span class="text-gray-400 text-base">→</span>
        </a>

        <a
          href="https://wa.me/85212345678"
          target="_blank"
          class="flex items-center gap-3.5 p-4 bg-white/3 border border-white/6 rounded-2xl hover:bg-gold-400/8 hover:border-gold-400/20 transition-all duration-250 no-underline hover:translate-x-1"
        >
          <div class="w-11 h-11 rounded-xl flex items-center justify-center text-xl bg-green-500 shrink-0">
            📱
          </div>
          <div class="flex-1">
            <div class="text-[15px] font-bold text-white mb-0.5">WhatsApp</div>
            <div class="text-xs text-zinc-400">+852 1234 5678</div>
          </div>
          <span class="text-gray-400 text-base">→</span>
        </a>

        <a
          href="mailto:support@fulomax.com"
          class="flex items-center gap-3.5 p-4 bg-white/3 border border-white/6 rounded-2xl hover:bg-gold-400/8 hover:border-gold-400/20 transition-all duration-250 no-underline hover:translate-x-1"
        >
          <div class="w-11 h-11 rounded-xl flex items-center justify-center text-xl bg-orange-500 shrink-0">
            📧
          </div>
          <div class="flex-1">
            <div class="text-[15px] font-bold text-white mb-0.5">Email</div>
            <div class="text-xs text-zinc-400">support@fulomax.com</div>
          </div>
          <span class="text-gray-400 text-base">→</span>
        </a>
      </div>
    </template>

    <template #footer>
      <!-- Footer -->
      <div class="px-6 py-4 text-center border-t border-white/8 w-full">
        <div class="text-[13px] text-zinc-400 mb-3">
          <strong class="text-gold-400">{{ $t('common.serviceHours') }}：</strong>{{ $t('common.serviceHoursVal') }}
        </div>
        <button
          class="px-10 py-3 bg-white/5 border border-white/12 rounded-xl text-zinc-300 text-[14px] font-semibold cursor-pointer transition-all duration-200 hover:bg-white/8 hover:text-white hover:border-white/20 w-full"
          @click="isOpen = false"
        >
          {{ $t('common.close') }}
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
const emit = defineEmits(['close'])

const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})
</script>
