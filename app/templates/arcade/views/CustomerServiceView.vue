<template>
  <div>
    <template v-if="docKey">
      <PageHeader :title="policyDoc?.title || $t('footer.legal')" back="/">
        <template #right>
          <NuxtLink :to="storeContext.path('/help')" class="btn btn--tonal btn--sm no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
        </template>
      </PageHeader>

      <div v-if="docLoading" class="card p-5 tab:p-8">
        <div class="skeleton mb-4 h-7 w-48" />
        <div class="skeleton mb-2 h-4 w-full" />
        <div class="skeleton mb-2 h-4 w-11/12" />
        <div class="skeleton h-4 w-2/3" />
      </div>

      <article v-else-if="fileType === 'image'" class="card p-5 tab:p-8">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <h2 class="h-section text-fg">{{ policyDoc?.title || $t('footer.legal') }}</h2>
        </div>
        <div class="rounded-xl bg-n4 p-2 text-center">
          <img :src="storePolicyUrl" class="mx-auto block max-w-full rounded-lg object-contain shadow-sm" />
        </div>
      </article>

      <article v-else-if="fileType === 'txt'" class="card p-5 tab:p-8">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <h2 class="h-section text-fg">{{ policyDoc?.title || $t('footer.legal') }}</h2>
        </div>
        <div v-if="textLoading" class="flex min-h-[160px] items-center justify-center">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-accent" />
        </div>
        <pre v-else class="whitespace-pre-wrap font-sans text-sm leading-6 text-n72 break-words">{{ textContent }}</pre>
      </article>

      <article v-else-if="fileType === 'pdf'" class="card p-5 tab:p-8">
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 class="h-section text-fg">{{ policyDoc?.title || $t('footer.legal') }}</h2>
          <a
            v-if="pdfBlobUrl"
            :href="pdfBlobUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--tonal btn--sm h-8 gap-1.5 text-xs"
          >
            <UIcon name="i-lucide-external-link" class="size-3.5" />
            <span>{{ $t('customerService.openInNewWindow') }}</span>
          </a>
        </div>
        <div v-if="pdfLoading" class="flex min-h-[300px] flex-col items-center justify-center gap-2">
          <UIcon name="i-lucide-loader-circle" class="size-7 animate-spin text-accent" />
          <span class="text-xs text-n56">{{ $t('common.loading') }}</span>
        </div>
        <iframe v-else-if="pdfBlobUrl" :src="pdfBlobUrl" class="h-[75vh] w-full rounded-xl border border-n8 bg-white" />
        <div v-else class="flex min-h-[300px] flex-col items-center justify-center rounded-xl bg-n4 p-6 text-center">
          <div class="mb-3 flex size-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <UIcon name="i-lucide-file-text" class="size-8" />
          </div>
          <h4 class="mb-1 text-sm font-bold text-fg">{{ policyDoc?.title || $t('footer.legal') }}</h4>
          <p class="mb-5 max-w-sm text-xs leading-5 text-n56">
            {{ $t('customerService.pdfHint') }}
          </p>
          <a
            :href="storePolicyUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--filled btn--sm gap-2"
          >
            <UIcon name="i-lucide-download" class="size-4" />
            <span>{{ $t('customerService.openOrDownload') }}</span>
          </a>
        </div>
      </article>

      <article v-else-if="policyDoc" class="card p-5 tab:p-8">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <h2 class="h-section text-fg">{{ policyDoc.title }}</h2>
          <span v-if="policyDoc.version" class="badge badge--neutral">{{ $t('customerService.version') }} {{ policyDoc.version }}</span>
        </div>
        <div
          class="text-sm leading-6 text-n72 [&_p]:mb-3 [&_h3]:text-fg [&_h3]:font-bold [&_h3]:mt-4 [&_h2]:text-fg [&_h2]:font-bold [&_h2]:mt-5 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-accent [&_strong]:text-fg [&_strong]:font-semibold [&_hr]:my-6 [&_hr]:border-fg/10 [&_li]:mb-1.5"
          v-html="policyDoc.content"
        />
      </article>

      <div v-else class="card flex flex-col items-center justify-center px-4 py-16 text-center">
        <UIcon name="i-lucide-file-text" class="mb-3 size-8 text-n32" />
        <div class="text-sm font-bold text-fg">{{ $t('customerService.policyUnavailable') }}</div>
        <NuxtLink :to="storeContext.path('/help')" class="btn btn--tonal btn--sm mt-5 no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
      </div>
    </template>

    <template v-else>
      <PageHeader :title="$t('help.contact')" :subtitle="$t('customerService.contactDescription')" back="/" />

      <div v-if="channels.length" class="grid gap-3 tab:grid-cols-2">
        <a
          v-for="channel in channels"
          :key="channel.href"
          :href="channel.href"
          target="_blank"
          rel="noopener noreferrer"
          class="card card--hover flex items-center gap-3 px-5 py-4 no-underline"
        >
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-n8 text-fg">
            <UIcon :name="channel.icon" class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold tracking-tight text-fg">{{ channel.title }}</span>
            <span class="block break-all text-xs font-semibold text-n56">{{ channel.desc }}</span>
          </span>
          <UIcon name="i-lucide-arrow-up-right" class="size-4 text-n56" />
        </a>
      </div>
      <p v-else class="card p-6 text-sm text-n56">{{ $t('customerService.noChannels') }}</p>
      <section v-if="hours" class="card mt-5 p-5 tab:p-6">
        <h2 class="h-card mb-3">{{ $t('common.serviceHours') }}</h2>
        <p class="whitespace-pre-wrap break-words text-sm leading-6 text-n72">{{ hours }}</p>
      </section>
      <section class="card mt-5 p-5 tab:p-6">
        <h2 class="h-card mb-2">{{ $t('help.title') }}</h2>
        <p class="mb-4 text-sm text-n56">{{ $t('help.description') }}</p>
        <NuxtLink :to="storeContext.path('/help')" class="btn btn--filled no-underline">{{ $t('help.open') }}</NuxtLink>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { CustomerServicePageVM } from '~/composables/useCustomerServicePage'

const props = defineProps<{ vm: CustomerServicePageVM }>()
const {
  channels, hours, docKey, policyDoc, docLoading,
  storePolicyUrl, fileType, textContent, textLoading,
  pdfBlobUrl, pdfLoading, pdfError,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>
