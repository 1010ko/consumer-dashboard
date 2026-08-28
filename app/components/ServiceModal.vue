<template>
  <UModal
    v-model:open="isOpen"
    :ui="{
      content: 'max-w-sm',
    }"
  >
    <template #header>
      <div class="flex items-center justify-between w-full">
        <h3 class="text-base font-bold text-white flex items-center gap-2">
          <UIcon name="i-heroicons-chat-bubble-left-right" class="w-5 h-5 text-[#ffd700]" />
          {{ $t('modal.contactService') }}
        </h3>
        <button
          class="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/15 transition-all cursor-pointer"
          @click="isOpen = false"
        >
          <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
        </button>
      </div>
    </template>

    <template #body>
      <div class="space-y-4">
        <!-- Subtitle banner -->
        <div class="text-center py-2">
          <div class="w-14 h-14 mx-auto mb-3 bg-linear-to-br from-gold-400/20 to-gold-500/10 border border-gold-400/30 rounded-2xl flex items-center justify-center text-2xl shadow-inner">
            💬
          </div>
          <p class="text-xs text-zinc-400 leading-relaxed">{{ $t('modal.serviceDesc') }}</p>
        </div>

        <!-- Contact channels -->
        <div class="flex flex-col gap-2.5">
          <a
            href="https://twitter.com/FuloMax"
            target="_blank"
            class="flex items-center gap-3.5 p-3.5 bg-white/5 border border-white/10 rounded-xl hover:bg-gold-400/10 hover:border-gold-400/30 transition-all no-underline group cursor-pointer"
          >
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-blue-500 shrink-0 font-bold text-white">
              𝕏
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-white group-hover:text-gold-400 transition-colors">Twitter / X</div>
              <div class="text-xs text-zinc-400 truncate">@FuloMax - {{ $t('modal.quickResponse') }}</div>
            </div>
            <UIcon name="i-heroicons-arrow-up-right" class="w-4 h-4 text-zinc-400 group-hover:text-gold-400 group-hover:translate-x-0.5 transition-all" />
          </a>

          <a
            href="https://wa.me/85212345678"
            target="_blank"
            class="flex items-center gap-3.5 p-3.5 bg-white/5 border border-white/10 rounded-xl hover:bg-gold-400/10 hover:border-gold-400/30 transition-all no-underline group cursor-pointer"
          >
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-emerald-500 shrink-0 text-white">
              <UIcon name="i-heroicons-device-phone-mobile" class="w-5 h-5" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-white group-hover:text-gold-400 transition-colors">WhatsApp</div>
              <div class="text-xs text-zinc-400 truncate">+852 1234 5678</div>
            </div>
            <UIcon name="i-heroicons-arrow-up-right" class="w-4 h-4 text-zinc-400 group-hover:text-gold-400 group-hover:translate-x-0.5 transition-all" />
          </a>

          <a
            href="mailto:support@fulomax.com"
            class="flex items-center gap-3.5 p-3.5 bg-white/5 border border-white/10 rounded-xl hover:bg-gold-400/10 hover:border-gold-400/30 transition-all no-underline group cursor-pointer"
          >
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-amber-500 shrink-0 text-white">
              <UIcon name="i-heroicons-envelope" class="w-5 h-5" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-white group-hover:text-gold-400 transition-colors">Email</div>
              <div class="text-xs text-zinc-400 truncate">support@fulomax.com</div>
            </div>
            <UIcon name="i-heroicons-arrow-up-right" class="w-4 h-4 text-zinc-400 group-hover:text-gold-400 group-hover:translate-x-0.5 transition-all" />
          </a>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="w-full space-y-3 text-center">
        <div class="text-xs text-zinc-400">
          <span class="text-gold-400 font-semibold">{{ $t('common.serviceHours') }}：</span>
          <span>{{ $t('common.serviceHoursVal') }}</span>
        </div>
        <button
          class="w-full py-2.5 bg-white/5 border border-white/10 rounded-xl text-zinc-300 text-xs font-semibold hover:bg-white/10 hover:text-white transition-all cursor-pointer"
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
