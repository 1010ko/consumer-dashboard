<template>
  <div>
    <template v-if="docKey">
      <ArcadePageHead :title="policyDoc?.title || $t('footer.legal')" back="/help">
        <template #right>
          <NuxtLink :to="storeContext.path('/help')" class="ac-btn ac-btn--ghost ac-btn--sm no-underline">
            <UIcon name="i-lucide-circle-help" style="width: 16px; height: 16px" />
            <span>{{ $t('customerService.backToHelp') }}</span>
          </NuxtLink>
        </template>
      </ArcadePageHead>

      <div class="mx-auto w-full max-w-[880px]">
        <div v-if="docLoading" class="ac-panel p-5 tab:p-10">
          <div class="skeleton mb-5 h-8 w-56 rounded-md" />
          <div class="skeleton mb-2.5 h-4 w-full rounded" />
          <div class="skeleton mb-2.5 h-4 w-11/12 rounded" />
          <div class="skeleton h-4 w-2/3 rounded" />
        </div>

        <article v-else-if="fileType === 'image'" class="ac-panel p-5 tab:p-10">
          <h2 class="mb-5 text-xl font-bold leading-8 tab:text-2xl">{{ policyDoc?.title || $t('footer.legal') }}</h2>
          <div class="rounded-lg p-2 text-center" style="background: #f6f3ff">
            <img :src="storePolicyUrl" class="mx-auto block max-w-full rounded-md object-contain" />
          </div>
        </article>

        <article v-else-if="fileType === 'txt'" class="ac-panel p-5 tab:p-10">
          <h2 class="mb-5 text-xl font-bold leading-8 tab:text-2xl">{{ policyDoc?.title || $t('footer.legal') }}</h2>
          <div v-if="textLoading" class="flex min-h-[160px] items-center justify-center">
            <UIcon name="i-lucide-loader-circle" class="animate-spin" style="width: 26px; height: 26px; color: var(--color-accent)" />
          </div>
          <pre v-else class="ac-muted mx-auto max-w-[760px] whitespace-pre-wrap break-words font-sans text-[15px] leading-[1.75]">{{ textContent }}</pre>
        </article>

        <article v-else-if="fileType === 'pdf'" class="ac-panel p-5 tab:p-10">
          <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-xl font-bold leading-8 tab:text-2xl">{{ policyDoc?.title || $t('footer.legal') }}</h2>
            <a
              v-if="pdfBlobUrl"
              :href="pdfBlobUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="ac-btn ac-btn--line ac-btn--sm no-underline"
            >
              <UIcon name="i-lucide-external-link" style="width: 15px; height: 15px" />
              <span>{{ $t('customerService.openInNewWindow') }}</span>
            </a>
          </div>
          <div v-if="pdfLoading" class="flex min-h-[300px] flex-col items-center justify-center gap-2">
            <UIcon name="i-lucide-loader-circle" class="animate-spin" style="width: 28px; height: 28px; color: var(--color-accent)" />
            <span class="ac-muted text-xs">{{ $t('common.loading') }}</span>
          </div>
          <iframe
            v-else-if="pdfBlobUrl"
            :src="pdfBlobUrl"
            :title="policyDoc?.title || $t('footer.legal')"
            class="h-[75vh] w-full rounded-lg bg-white"
            style="border: 1px solid var(--ac-step-line)"
          />
          <div v-else class="flex min-h-[300px] flex-col items-center justify-center rounded-lg p-6 text-center" style="background: #f6f3ff">
            <span class="ac-status ac-status--brand mb-4 h-14 w-14">
              <UIcon name="i-lucide-file-text" style="width: 26px; height: 26px" />
            </span>
            <h4 class="mb-1 text-base font-bold">{{ policyDoc?.title || $t('footer.legal') }}</h4>
            <p class="ac-muted mb-5 max-w-sm text-sm leading-6">{{ $t('customerService.pdfHint') }}</p>
            <a
              :href="storePolicyUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="ac-btn ac-btn--primary no-underline"
            >
              <UIcon name="i-lucide-download" style="width: 16px; height: 16px" />
              <span>{{ $t('customerService.openOrDownload') }}</span>
            </a>
          </div>
        </article>

        <article v-else-if="policyDoc" class="ac-panel p-5 tab:p-10">
          <div class="mx-auto max-w-[760px]">
            <div class="mb-6 flex flex-wrap items-center gap-3 border-b pb-5" style="border-color: var(--ac-step-line)">
              <h2 class="text-xl font-bold leading-8 tab:text-[26px] tab:leading-9">{{ policyDoc.title }}</h2>
              <span v-if="policyDoc.version" class="rounded-full px-2.5 py-0.5 text-xs font-semibold" style="background: #f3eefa; color: var(--ac-step-muted)">
                {{ $t('customerService.version') }} {{ policyDoc.version }}
              </span>
            </div>
            <div class="ac-doc" v-html="policyDoc.content" />
          </div>
        </article>

        <div v-else class="ac-panel flex flex-col items-center justify-center px-4 py-16 text-center">
          <span class="ac-status ac-status--warn mb-4 h-14 w-14">
            <UIcon name="i-lucide-file-text" style="width: 26px; height: 26px" />
          </span>
          <div class="text-base font-bold">{{ $t('customerService.policyUnavailable') }}</div>
          <NuxtLink :to="storeContext.path('/help')" class="ac-btn ac-btn--line mt-5 no-underline">{{ $t('customerService.backToHelp') }}</NuxtLink>
        </div>
      </div>
    </template>

    <template v-else>
      <ArcadePageHead :title="$t('help.contact')" :subtitle="$t('customerService.contactDescription')" back="/" />

      <div v-if="channels.length" class="grid gap-3 tab:grid-cols-2">
        <a
          v-for="channel in channels"
          :key="channel.href"
          :href="channel.href"
          target="_blank"
          rel="noopener noreferrer"
          class="ac-panel ac-channel flex items-center gap-4 px-5 py-4 no-underline"
        >
          <span class="ac-status ac-status--brand h-12 w-12">
            <UIcon :name="channel.icon" style="width: 22px; height: 22px" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-[15px] font-bold leading-6" style="color: var(--ac-step-ink)">{{ channel.title }}</span>
            <span class="block break-all text-[13px] leading-5" style="color: var(--ac-step-muted)">{{ channel.desc }}</span>
          </span>
          <UIcon name="i-lucide-arrow-up-right" style="width: 18px; height: 18px; color: var(--color-accent)" />
        </a>
      </div>
      <p v-else class="ac-panel ac-muted p-6 text-sm">{{ $t('customerService.noChannels') }}</p>

      <div class="mt-5 grid gap-5 desk:grid-cols-2 desk:items-stretch">
        <section v-if="hours" class="ac-panel p-5 tab:p-6">
          <h2 class="flex items-center gap-2 text-lg font-bold leading-7">
            <UIcon name="i-lucide-clock" style="width: 18px; height: 18px; color: var(--color-accent)" />
            {{ $t('common.serviceHours') }}
          </h2>
          <p class="ac-muted mt-3 whitespace-pre-wrap break-words text-sm leading-6">{{ hours }}</p>
        </section>
        <section class="ac-panel flex flex-col items-start p-5 tab:p-6">
          <h2 class="text-lg font-bold leading-7">{{ $t('help.title') }}</h2>
          <p class="ac-muted mt-1 mb-4 text-sm leading-6">{{ $t('help.description') }}</p>
          <NuxtLink :to="storeContext.path('/help')" class="ac-btn ac-btn--primary mt-auto no-underline">{{ $t('help.open') }}</NuxtLink>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { CustomerServicePageVM } from '~/composables/useCustomerServicePage'
import ArcadePageHead from '../components/ArcadePageHead.vue'

const props = defineProps<{ vm: CustomerServicePageVM }>()
const {
  channels, hours, docKey, policyDoc, docLoading,
  storePolicyUrl, fileType, textContent, textLoading,
  pdfBlobUrl, pdfLoading, pdfError,
} = toRefs(props.vm)

const storeContext = useStoreContext()
</script>

<style scoped>
.ac-channel { transition: transform 0.15s ease, box-shadow 0.15s ease; }
@media (hover: hover) and (pointer: fine) {
  .ac-channel:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgb(0 0 0 / 0.35), inset 0 0 0 2px var(--color-accent); }
}

/* 政策正文：白卡长文排版（15/1.75），全局 ul/ol 清零的缩进在这里补回 */
.ac-doc { font-size: 15px; line-height: 1.75; color: #3d2a47; overflow-wrap: anywhere; }
/* 后台政策 HTML 自带按深色主题写的 Tailwind 类（text-n72、bg-n4 等），放进白卡会变成浅字/隐形底：
   文字一律继承正文色，带底色类的块改成浅紫底（未分层样式压过工具类层） */
.ac-doc :deep(*) { color: inherit; }
.ac-doc :deep([class*="bg-"]) { background: #f6f3ff; border-color: var(--ac-step-line); }
.ac-doc :deep(h1), .ac-doc :deep(h2) { margin: 28px 0 12px; font-size: 20px; line-height: 1.4; font-weight: 700; color: var(--ac-step-ink); }
.ac-doc :deep(h3) { margin: 22px 0 10px; font-size: 17px; line-height: 1.5; font-weight: 700; color: var(--ac-step-ink); }
.ac-doc :deep(h4) { margin: 18px 0 8px; font-size: 15px; font-weight: 700; color: var(--ac-step-ink); }
.ac-doc :deep(> :first-child) { margin-top: 0; }
.ac-doc :deep(p) { margin: 0 0 14px; }
.ac-doc :deep(ul) { margin: 0 0 14px !important; padding-left: 22px !important; list-style: disc; }
.ac-doc :deep(ol) { margin: 0 0 14px !important; padding-left: 22px !important; list-style: decimal; }
.ac-doc :deep(li) { margin-bottom: 6px; }
.ac-doc :deep(li::marker) { color: var(--color-accent); }
.ac-doc :deep(a) { color: var(--color-accent) !important; text-decoration: underline !important; text-underline-offset: 2px; }
.ac-doc :deep(strong) { font-weight: 600; color: var(--ac-step-ink); }
.ac-doc :deep(hr) { margin: 24px 0; border: 0; border-top: 1px solid var(--ac-step-line); }
.ac-doc :deep(blockquote) { margin: 0 0 14px; border-left: 3px solid var(--color-accent); padding: 4px 0 4px 14px; color: var(--ac-step-muted); }
.ac-doc :deep(table) { width: 100%; margin: 0 0 14px; border-collapse: collapse; font-size: 14px; display: block; overflow-x: auto; }
.ac-doc :deep(th), .ac-doc :deep(td) { border: 1px solid var(--ac-step-line); padding: 8px 10px; text-align: left; }
.ac-doc :deep(th) { background: #f6f3ff; font-weight: 600; color: var(--ac-step-ink); }
.ac-doc :deep(img) { max-width: 100%; height: auto; border-radius: 6px; }
</style>
