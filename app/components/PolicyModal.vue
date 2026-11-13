<template>
  <UModal v-model:open="isOpen" :title="modalTitle" :ui="{ content: 'max-w-2xl max-h-[88vh]' }">
    <template #body>
      <!-- 加载中 -->
      <div v-if="loading" class="flex min-h-[240px] items-center justify-center">
        <UIcon name="i-lucide-loader-circle" class="size-7 animate-spin text-accent" />
      </div>

      <!-- 图片类型 (PNG / WEBP / JPG / GIF) -->
      <div
        v-else-if="fileType === 'image'"
        class="max-h-[65vh] overflow-y-auto overscroll-contain rounded-xl bg-n4 p-2 text-center"
      >
        <img
          :src="currentUrl"
          :alt="modalTitle"
          class="mx-auto block max-w-full rounded-lg object-contain shadow-sm"
          loading="lazy"
        />
      </div>

      <!-- 纯文本类型 (TXT) -->
      <div v-else-if="fileType === 'txt'" class="max-h-[65vh] overflow-y-auto rounded-xl bg-n4 p-4 text-xs font-normal leading-6 text-n72 tab:p-6 tab:text-sm">
        <div v-if="textLoading" class="flex min-h-[160px] items-center justify-center">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-accent" />
        </div>
        <p v-else-if="textError" class="text-center text-n48 py-8">
          {{ $t('customerService.policyUnavailable') }}
        </p>
        <pre v-else class="whitespace-pre-wrap font-sans break-words">{{ textContent }}</pre>
      </div>

      <!-- PDF 类型：仅使用 blobUrl 渲染，防止直接请求带 attachment 头触发浏览器静默下载 -->
      <div v-else-if="fileType === 'pdf'" class="flex flex-col gap-2">
        <div v-if="pdfLoading" class="flex min-h-[300px] flex-col items-center justify-center gap-2">
          <UIcon name="i-lucide-loader-circle" class="size-7 animate-spin text-accent" />
          <span class="text-xs text-n56">{{ $t('common.loading') }}</span>
        </div>

        <template v-else-if="pdfBlobUrl">
          <div class="flex items-center justify-end">
            <a
              :href="pdfBlobUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
            >
              <UIcon name="i-lucide-external-link" class="size-3.5" />
              <span>{{ $t('customerService.openInNewWindow') }}</span>
            </a>
          </div>
          <iframe
            :src="pdfBlobUrl"
            class="h-[62vh] w-full rounded-xl border border-n8 bg-white"
          />
        </template>

        <!-- 若跨域 CORS 拦截或无法通过 blob 预览，展示友好的下载/查看引导卡片，绝不自动触发下载 -->
        <div v-else class="flex min-h-[280px] flex-col items-center justify-center rounded-xl bg-n4 p-6 text-center">
          <div class="mb-3 flex size-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <UIcon name="i-lucide-file-text" class="size-8" />
          </div>
          <h4 class="mb-1 text-sm font-bold text-fg">{{ modalTitle }}</h4>
          <p class="mb-5 max-w-sm text-xs leading-5 text-n56">
            {{ $t('customerService.pdfHint') }}
          </p>
          <a
            :href="currentUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--filled btn--sm gap-2"
          >
            <UIcon name="i-lucide-download" class="size-4" />
            <span>{{ $t('customerService.openOrDownload') }}</span>
          </a>
        </div>
      </div>

      <!-- 兜底富文本 (默认内置协议文档) -->
      <div v-else class="max-h-[65vh] overflow-y-auto rounded-xl bg-n4 p-4 text-xs leading-6 text-n72 tab:p-6 tab:text-sm">
        <div
          v-if="fallbackContent"
          class="[&_p]:mb-3 [&_h3]:text-fg [&_h3]:font-bold [&_h3]:mt-4 [&_h2]:text-fg [&_h2]:font-bold [&_h2]:mt-5 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:text-fg"
          v-html="fallbackContent"
        />
        <p v-else class="text-center text-n48 py-8">
          {{ $t('customerService.policyUnavailable') }}
        </p>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full items-center justify-end gap-3">
        <button type="button" class="btn btn--filled btn--sm px-5" @click="isOpen = false">
          {{ $t('common.close') }}
        </button>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { getFallbackPolicy } from '~/data/policies'

const { t, locale } = useI18n()
const { isOpen, docType } = usePolicyModal()
const { policies, fetchPolicies, loading } = useStorePolicies()

// 商城未上传文件时：平台在总后台配置的政策文档优先，没有再用内置文本
const globalApi = useGlobalApi()
const siteDocContent = ref<Record<string, string>>({})
async function loadSiteDoc() {
  const key = docType.value
  const cacheKey = `${key}:${locale.value}`
  if (siteDocContent.value[cacheKey] !== undefined) return
  try {
    const res = await globalApi.getPolicyDocument(key)
    siteDocContent.value = { ...siteDocContent.value, [cacheKey]: res?.content || '' }
  } catch {
    siteDocContent.value = { ...siteDocContent.value, [cacheKey]: '' }
  }
}

const modalTitle = computed(() => {
  return docType.value === 'terms'
    ? t('login.userAgreement')
    : t('login.privacyPolicy')
})

const currentUrl = computed(() => {
  return docType.value === 'terms'
    ? (policies.value.termsUrl || '')
    : (policies.value.privacyUrl || '')
})

const fileType = computed<'image' | 'txt' | 'pdf' | 'fallback'>(() => {
  const url = currentUrl.value
  if (!url) return 'fallback'
  const clean = (url.split('?')[0] || '').toLowerCase()
  if (/\.(png|jpe?g|webp|gif|bmp|svg)$/.test(clean)) return 'image'
  if (/\.txt$/.test(clean)) return 'txt'
  if (/\.pdf$/.test(clean)) return 'pdf'
  return 'fallback'
})

const textContent = ref('')
const textLoading = ref(false)
const textError = ref(false)

async function loadText(url: string) {
  textLoading.value = true
  textError.value = false
  textContent.value = ''
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('Fetch failed')
    textContent.value = await res.text()
  } catch {
    textError.value = true
  } finally {
    textLoading.value = false
  }
}

const pdfBlobUrl = ref('')
const pdfLoading = ref(false)
const pdfError = ref(false)

async function loadPdf(url: string) {
  pdfLoading.value = true
  pdfError.value = false
  if (pdfBlobUrl.value) {
    URL.revokeObjectURL(pdfBlobUrl.value)
    pdfBlobUrl.value = ''
  }
  try {
    let fetchUrl = url
    try {
      const parsed = new URL(url)
      parsed.searchParams.set('response-content-disposition', 'inline')
      fetchUrl = parsed.toString()
    } catch {}

    const res = await fetch(fetchUrl)
    if (!res.ok) throw new Error('Fetch failed')
    const blob = await res.blob()
    const cleanBlob = new Blob([blob], { type: 'application/pdf' })
    pdfBlobUrl.value = URL.createObjectURL(cleanBlob)
  } catch {
    pdfError.value = true
  } finally {
    pdfLoading.value = false
  }
}

watch(
  [isOpen, currentUrl, fileType, locale],
  ([open, url, type]) => {
    if (open) {
      fetchPolicies()
      if (type === 'fallback') {
        loadSiteDoc()
      } else if (type === 'txt' && url) {
        loadText(url)
      } else if (type === 'pdf' && url) {
        loadPdf(url)
      }
    } else {
      if (pdfBlobUrl.value) {
        URL.revokeObjectURL(pdfBlobUrl.value)
        pdfBlobUrl.value = ''
      }
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (pdfBlobUrl.value) {
    URL.revokeObjectURL(pdfBlobUrl.value)
  }
})

const fallbackContent = computed(() => {
  const key = docType.value === 'terms' ? 'terms' : 'privacy'
  const site = siteDocContent.value[`${key}:${locale.value}`]
  if (site) return site
  const doc = getFallbackPolicy(key, locale.value)
  return doc?.content || ''
})
</script>
