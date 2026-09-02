<template>
  <div class="absolute inset-x-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-n8 bg-[#101012] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.6)]">
    <!-- Suggestions -->
    <template v-if="query.trim()">
      <button
        v-for="s in suggestions"
        :key="s"
        class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-white hover:bg-n12"
        @click="emit('select', s)"
      >
        <UIcon name="i-lucide-search" class="size-4 text-n56" />
        <span class="truncate">{{ s }}</span>
      </button>
      <div v-if="!suggestions.length" class="px-3 py-3 text-xs font-semibold text-n56">
        {{ $t('header.noResults') }}
      </div>
    </template>

    <template v-else>
      <div v-if="history.length" class="mb-1">
        <div class="flex items-center justify-between px-3 pb-1 pt-2 text-[11px] font-bold text-n56">
          <span>{{ $t('header.searchHistory') }}</span>
          <button class="text-n56 hover:text-white" @click="emit('clear')">{{ $t('common.clear') }}</button>
        </div>
        <button
          v-for="h in history"
          :key="h"
          class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-n72 hover:bg-n12 hover:text-white"
          @click="emit('select', h)"
        >
          <UIcon name="i-lucide-history" class="size-4 text-n56" />
          <span class="truncate">{{ h }}</span>
        </button>
      </div>
      <div class="px-3 pb-1 pt-2 text-[11px] font-bold text-n56">{{ $t('header.hotSearches') }}</div>
      <div class="flex flex-wrap gap-1.5 px-2 pb-2">
        <button v-for="s in hot" :key="s" class="chip h-8 text-xs" @click="emit('select', s)">{{ s }}</button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  query: string
  history: string[]
  hot: string[]
  suggestions: string[]
}>()
const emit = defineEmits<{ select: [text: string]; clear: [] }>()
</script>
