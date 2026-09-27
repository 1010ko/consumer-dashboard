<template>
  <UModal v-model:open="isOpen" :title="$t('modal.contactService')" :description="$t('modal.serviceDesc')" :ui="{ content: 'max-w-sm' }">
    <template #body>
      <div class="flex flex-col gap-2">
        <a
          v-for="c in channels"
          :key="c.title"
          :href="c.href"
          target="_blank"
          rel="noopener"
          class="card card--hover group flex items-center gap-3 p-3 no-underline"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-white">
            <UIcon :name="c.icon" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold text-white">{{ c.title }}</span>
            <span class="block truncate text-xs font-semibold text-n56">{{ c.desc }}</span>
          </span>
          <UIcon name="i-lucide-arrow-up-right" class="size-4 text-n56 transition-colors group-hover:text-white" />
        </a>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full items-center justify-between gap-3">
        <span class="text-xs font-semibold text-n56">
          <span class="text-white">{{ $t('common.serviceHours') }}</span> · {{ $t('common.serviceHoursVal') }}
        </span>
        <button class="btn btn--tonal btn--sm" @click="isOpen = false">{{ $t('common.close') }}</button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
const { t } = useI18n()
const storeContext = useStoreContext()
const emit = defineEmits(['close'])

const isOpen = ref(true)
watch(isOpen, (val) => {
  if (!val) emit('close')
})

const channels = computed(() => [
  {
    title: 'Email',
    desc: storeContext.store.value?.customerServiceEmail || 'support@giftumo.com',
    href: `mailto:${storeContext.store.value?.customerServiceEmail || 'support@giftumo.com'}`,
    icon: 'i-lucide-mail',
  },
  // { title: 'Telegram', desc: '@GiftumoSupport', href: 'https://t.me/FuloMaxSupport', icon: 'i-simple-icons-telegram' },
  // { title: 'WhatsApp', desc: '+852 1234 5678', href: 'https://wa.me/85212345678', icon: 'i-simple-icons-whatsapp' },
  // { title: 'X', desc: `@FuloMax · ${t('modal.quickResponse')}`, href: 'https://twitter.com/FuloMax', icon: 'i-simple-icons-x' },
])
</script>
