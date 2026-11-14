<template>
  <div>
    <template v-if="docKey">
      <MarketPageHead
        :title="policyDoc?.title || $t('footer.legal')"
        parent="/help"
        :parent-label="$t('help.title')"
      >
        <template #right>
          <span v-if="policyDoc?.version" class="badge badge--neutral">{{ $t('customerService.version') }} {{ policyDoc.version }}</span>
        </template>
      </MarketPageHead>

      <!-- 文档阅读区：正文最大宽度 760，居中，行高 1.75 -->
      <div class="card mx-auto max-w-[840px] px-5 py-6 tab:px-10 tab:py-10">
        <div v-if="docLoading" class="mx-auto max-w-[760px]">
          <div class="skeleton mb-5 h-7 w-56 rounded-md" />
          <div class="skeleton mb-2.5 h-4 w-full rounded" />
          <div class="skeleton mb-2.5 h-4 w-11/12 rounded" />
          <div class="skeleton mb-2.5 h-4 w-full rounded" />
          <div class="skeleton h-4 w-2/3 rounded" />
        </div>

        <article v-else-if="fileType === 'image'" class="mx-auto max-w-[760px]">
          <img :src="storePolicyUrl" :alt="policyDoc?.title || $t('footer.legal')" class="mx-auto block max-w-full rounded-lg object-contain ring-1 ring-n8" />
        </article>

        <article v-else-if="fileType === 'txt'" class="mx-auto max-w-[760px]">
          <div v-if="textLoading" class="flex min-h-[160px] items-center justify-center">
            <UIcon name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 24px; height: 24px" />
          </div>
          <pre v-else class="whitespace-pre-wrap break-words font-sans text-[15px] leading-[1.75] text-n72">{{ textContent }}</pre>
        </article>

        <article v-else-if="fileType === 'pdf'" class="mx-auto max-w-[760px]">
          <div v-if="pdfBlobUrl" class="mb-4 flex justify-end">
            <a
              :href="pdfBlobUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--outline btn--sm h-10 gap-1.5 rounded-lg desk:h-8"
            >
              <UIcon name="i-lucide-external-link" class="size-4" />
              <span>{{ $t('customerService.openInNewWindow') }}</span>
            </a>
          </div>
          <div v-if="pdfLoading" class="flex min-h-[300px] flex-col items-center justify-center gap-2">
            <UIcon name="i-lucide-loader-circle" class="animate-spin text-accent" style="width: 28px; height: 28px" />
            <span class="text-xs text-n56">{{ $t('common.loading') }}</span>
          </div>
          <iframe v-else-if="pdfBlobUrl" :src="pdfBlobUrl" :title="policyDoc?.title || $t('footer.legal')" class="h-[75vh] w-full rounded-lg border border-n8 bg-white" />
          <div v-else class="flex min-h-[300px] flex-col items-center justify-center rounded-lg bg-n2 p-6 text-center ring-1 ring-inset ring-n8">
            <span class="mk-grad-badge mb-4 h-14 w-14"><UIcon name="i-lucide-file-text" style="width: 26px; height: 26px" /></span>
            <h2 class="mb-1 text-base font-semibold text-fg">{{ policyDoc?.title || $t('footer.legal') }}</h2>
            <p class="mb-5 max-w-sm text-[13px] leading-5 text-n56">{{ $t('customerService.pdfHint') }}</p>
            <a
              :href="storePolicyUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--filled btn--md h-10 gap-2 rounded-lg px-5"
            >
              <UIcon name="i-lucide-download" class="size-4" />
              <span>{{ $t('customerService.openOrDownload') }}</span>
            </a>
          </div>
        </article>

        <article v-else-if="policyDoc" class="mk-doc mx-auto max-w-[760px]" v-html="policyDoc.content" />

        <div v-else class="flex flex-col items-center justify-center px-4 py-12 text-center">
          <span class="mk-status mk-status--muted mb-4 h-14 w-14"><UIcon name="i-lucide-file-text" style="width: 26px; height: 26px" /></span>
          <div class="text-base font-semibold text-fg">{{ $t('customerService.policyUnavailable') }}</div>
          <NuxtLink :to="storeContext.path('/help')" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 no-underline desk:h-9">{{ $t('customerService.backToHelp') }}</NuxtLink>
        </div>
      </div>

      <div v-if="!docLoading && policyDoc" class="mx-auto mt-4 flex max-w-[840px] justify-center">
        <NuxtLink :to="storeContext.path('/help')" class="flex items-center gap-1 py-2.5 no-underline">
          <UIcon name="i-lucide-arrow-left" class="text-n56" style="width: 16px; height: 16px" />
          <span class="mk-link">{{ $t('customerService.backToHelp') }}</span>
        </NuxtLink>
      </div>
    </template>

    <template v-else>
      <MarketPageHead
        :title="$t('help.contact')"
        :subtitle="$t('customerService.contactDescription')"
        parent="/help"
        :parent-label="$t('help.title')"
      />

      <div v-if="channels.length" class="mk-stagger grid gap-3 tab:grid-cols-2">
        <a
          v-for="channel in channels"
          :key="channel.href"
          :href="channel.href"
          target="_blank"
          rel="noopener noreferrer"
          class="card card--hover group flex items-center gap-4 px-5 py-4 no-underline"
        >
          <span class="mk-grad-badge h-11 w-11"><UIcon :name="channel.icon" style="width: 20px; height: 20px" /></span>
          <span class="min-w-0 flex-1">
            <span class="block text-[15px] font-medium text-fg">{{ channel.title }}</span>
            <span class="mt-0.5 block break-all text-[13px] text-n56">{{ channel.desc }}</span>
          </span>
          <UIcon name="i-lucide-arrow-up-right" class="shrink-0 text-n32 transition-colors group-hover:text-accent" style="width: 18px; height: 18px" />
        </a>
      </div>
      <div v-else class="mk-alert mk-alert--info">
        <UIcon name="i-lucide-info" />
        <span>{{ $t('customerService.noChannels') }}</span>
      </div>

      <div class="mt-5 grid gap-5 tab:grid-cols-2">
        <section v-if="hours" class="card p-5 tab:p-6">
          <h2 class="mk-title">{{ $t('common.serviceHours') }}</h2>
          <p class="mt-3 whitespace-pre-wrap break-words text-sm leading-[22px] text-n72">{{ hours }}</p>
        </section>
        <section class="card flex flex-col p-5 tab:p-6" :class="!hours && 'tab:col-span-2'">
          <h2 class="mk-title">{{ $t('help.title') }}</h2>
          <p class="mt-2 text-sm leading-[22px] text-n56">{{ $t('help.description') }}</p>
          <div class="mt-4">
            <NuxtLink :to="storeContext.path('/help')" class="btn btn--filled btn--md h-10 rounded-lg px-5 no-underline">{{ $t('help.open') }}</NuxtLink>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { CustomerServicePageVM } from '~/composables/useCustomerServicePage'
import MarketPageHead from '../components/MarketPageHead.vue'

const props = defineProps<{ vm: CustomerServicePageVM }>()
const {
  channels, hours, docKey, policyDoc, docLoading,
  storePolicyUrl, fileType, textContent, textLoading,
  pdfBlobUrl, pdfLoading,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>

<style scoped>
/* 政策正文（后台富文本 v-html）：15/1.75 正文、标题分级、列表补回缩进（全局把 ul/ol 的 padding 清零了） */
.mk-doc { font-size: 15px; line-height: 1.75; color: var(--color-n72); overflow-wrap: break-word; }
.mk-doc :deep(h1) { margin: 0 0 16px; font-size: 24px; line-height: 32px; font-weight: 600; color: var(--color-fg); }
.mk-doc :deep(h2) { margin: 32px 0 12px; font-size: 20px; line-height: 28px; font-weight: 600; color: var(--color-fg); }
.mk-doc :deep(h3) { margin: 24px 0 8px; font-size: 17px; line-height: 26px; font-weight: 600; color: var(--color-fg); }
.mk-doc :deep(h4) { margin: 20px 0 6px; font-size: 15px; font-weight: 600; color: var(--color-fg); }
.mk-doc :deep(> :first-child) { margin-top: 0; }
.mk-doc :deep(p) { margin: 0 0 14px; }
.mk-doc :deep(ul), .mk-doc :deep(ol) { margin: 0 0 14px !important; padding-left: 22px !important; }
.mk-doc :deep(ul) { list-style: disc; }
.mk-doc :deep(ol) { list-style: decimal; }
.mk-doc :deep(li) { margin-bottom: 6px; }
.mk-doc :deep(strong) { font-weight: 600; color: var(--color-fg); }
.mk-doc :deep(a) { color: var(--color-accent-pressed) !important; text-decoration: underline !important; text-underline-offset: 2px; }
.mk-doc :deep(hr) { margin: 28px 0; border: 0; border-top: 1px solid var(--mk-line); }
.mk-doc :deep(blockquote) { margin: 0 0 14px; padding: 8px 14px; border-left: 3px solid var(--color-n16); background: var(--color-n2); color: var(--color-n72); }
.mk-doc :deep(table) { width: 100%; margin: 0 0 14px; border-collapse: collapse; font-size: 14px; }
.mk-doc :deep(th), .mk-doc :deep(td) { padding: 8px 10px; border: 1px solid var(--mk-line); text-align: left; }
.mk-doc :deep(th) { background: var(--color-n2); font-weight: 600; color: var(--color-fg); }
</style>
