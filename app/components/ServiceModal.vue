<template>
  <UModal v-model:open="isOpen" :title="$t('modal.contactService')" :description="$t('customerService.contactDescription')" :ui="{ content: 'max-w-sm' }">
    <template #body>
      <div v-if="channels.length" class="flex flex-col gap-2">
        <a
          v-for="c in channels"
          :key="c.title"
          :href="c.href"
          target="_blank"
          rel="noopener noreferrer"
          class="card card--hover group flex items-center gap-3 p-3 no-underline"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-fg">
            <UIcon :name="c.icon" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold text-fg">{{ c.title }}</span>
            <span class="block truncate text-xs font-semibold text-n56">{{ c.desc }}</span>
          </span>
          <UIcon name="i-lucide-arrow-up-right" class="size-4 text-n56 transition-colors group-hover:text-fg" />
        </a>
      </div>
      <p v-else class="text-sm text-n56">{{ $t('customerService.noChannels') }}</p>
      <p v-if="hours" class="mt-4 whitespace-pre-wrap break-words text-sm text-n72">
        <span class="font-semibold text-fg">{{ $t('common.serviceHours') }}</span><br>{{ hours }}
      </p>
    </template>

    <template #footer>
      <div class="flex w-full items-center justify-between gap-3">
        <NuxtLink v-if="!isTelegram" :to="storeContext.path('/help')" class="text-sm font-semibold text-accent" @click="isOpen = false">{{ $t('help.open') }}</NuxtLink>
        <button class="btn btn--tonal btn--sm" @click="isOpen = false">{{ $t('common.close') }}</button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
const storeContext = useStoreContext()
const { isTelegram } = useTelegramMode()
const { channels, hours } = useStoreSupport()
const emit = defineEmits(['close'])

const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

</script>
