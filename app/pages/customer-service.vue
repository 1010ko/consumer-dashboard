<template>
  <div class="flex flex-col h-screen bg-dark-950">
    <!-- Header -->
    <header class="flex items-center gap-3 px-5 py-3 bg-linear-to-b from-dark-700 to-dark-500 border-b border-white/5 shrink-0">
      <button class="text-white text-lg cursor-pointer bg-transparent border-none" @click="navigateTo('/profile')">←</button>
      <div class="flex-1 text-center">
        <span class="text-base font-bold text-white block">在线客服</span>
        <UBadge color="success" variant="subtle" size="xs" class="inline-flex items-center gap-1 mt-0.5">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          在线
        </UBadge>
      </div>
      <div class="min-w-10"></div>
    </header>

    <!-- Main container -->
    <div class="flex-1 flex flex-col max-w-120 w-full mx-auto overflow-hidden">
      <!-- Welcome area -->
      <div class="p-5 shrink-0">
        <!-- Bot avatar -->
        <div class="w-14 h-14 rounded-full bg-linear-to-br from-gold-400/20 to-gold-500/10 border-2 border-gold-400/30 flex items-center justify-center text-[28px] mx-auto mb-3">🤖</div>

        <p class="text-center text-sm text-gray-400 mb-4">您好！我是FuloMax智能客服，请问有什么可以帮您？</p>

        <!-- Quick action buttons -->
        <div class="flex flex-wrap gap-2 justify-center mb-4">
          <UButton
            v-for="action in quickActions"
            :key="action"
            variant="outline"
            color="neutral"
            size="xs"
            :class="[
              'rounded-full text-[13px]',
              action === '🎧 转人工客服'
                ? 'bg-gold-400/10 border border-gold-400/30 text-gold-400 font-semibold'
                : 'bg-white/5 border border-white/10 text-gray-400'
            ]"
            @click="handleQuickAction(action)"
          >
            {{ action }}
          </UButton>
        </div>

        <!-- FAQ section -->
        <div class="mb-4">
          <div class="text-[13px] font-semibold text-gray-500 mb-2.5">常见问题</div>
          <div class="bg-white/3 border border-white/6 rounded-xl overflow-hidden">
            <div v-if="faqsLoading" class="px-3.5 py-3 text-[13px] text-gray-500 animate-pulse">加载中...</div>
            <div
              v-for="(faq, idx) in faqs"
              :key="idx"
              class="cursor-pointer border-b border-white/4 last:border-b-0"
              @click="toggleFaq(idx)"
            >
              <div class="flex justify-between items-center px-3.5 py-3 text-[13px] text-gray-300">
                <span>{{ faq.question }}</span>
                <span class="text-base text-gray-500">{{ openFaq === idx ? '−' : '+' }}</span>
              </div>
              <div v-if="openFaq === idx" class="px-3.5 pb-3 text-[13px] text-gray-500 leading-relaxed">
                {{ faq.answer }}
              </div>
            </div>
          </div>
        </div>

        <!-- Time divider -->
        <div class="text-center text-[11px] text-gray-600 py-2">今天 14:30</div>
      </div>

      <!-- Chat messages area -->
      <div ref="chatArea" class="flex-1 overflow-y-auto px-5 py-4">
        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          :class="[
            'flex gap-2.5 mb-4 items-start',
            msg.type === 'user' ? 'flex-row-reverse' : '',
            msg.type === 'system' ? 'justify-center' : ''
          ]"
        >
          <!-- Bot avatar -->
          <div v-if="msg.type === 'bot'" class="w-9 h-9 rounded-full bg-gold-400/20 flex items-center justify-center text-lg shrink-0">🤖</div>

          <!-- Message bubble -->
          <div
            :class="[
              msg.type === 'system'
                ? 'bg-white/4 rounded-full px-4 py-1.5 text-xs text-gray-500'
                : msg.type === 'bot'
                  ? 'bg-white/6 text-gray-300 rounded-2xl rounded-tl-sm px-4 py-3 max-w-70 text-sm leading-relaxed'
                  : 'bg-gold-400/20 text-gold-400 rounded-2xl rounded-tr-sm px-4 py-3 max-w-70 text-sm leading-relaxed'
            ]"
          >
            <div v-if="msg.type === 'system'" class="text-center">{{ msg.text }}</div>
            <template v-else>
              <div v-html="msg.text" />
              <!-- Order card -->
              <div v-if="msg.orderCard" class="mt-2.5 p-3 bg-white/5 rounded-[10px] border border-white/8">
                <div class="text-xs text-gray-500 mb-1">{{ msg.orderCard.id }}</div>
                <div class="text-[13px] text-emerald-500 font-semibold mb-1">{{ msg.orderCard.status }}</div>
                <div class="text-base font-extrabold text-gold-400">{{ msg.orderCard.amount }}</div>
              </div>
            </template>
          </div>

          <!-- User avatar -->
          <div v-if="msg.type === 'user'" class="w-9 h-9 rounded-full bg-gold-400 text-dark-800 text-sm font-extrabold flex items-center justify-center shrink-0">张</div>
        </div>

        <!-- Typing indicator -->
        <div v-if="isTyping" class="flex gap-2.5 mb-4 items-start">
          <div class="w-9 h-9 rounded-full bg-gold-400/20 flex items-center justify-center text-lg shrink-0">🤖</div>
          <div class="bg-white/6 rounded-2xl rounded-tl-sm px-5 py-4 flex gap-1 items-center">
            <span class="typing-dot w-2 h-2 rounded-full bg-gray-500" />
            <span class="typing-dot w-2 h-2 rounded-full bg-gray-500 animation-delay-200" />
            <span class="typing-dot w-2 h-2 rounded-full bg-gray-500 animation-delay-400" />
          </div>
        </div>
      </div>

      <!-- Input area -->
      <div class="px-4 py-3 border-t border-white/6 bg-dark-800/95 shrink-0">
        <div class="flex items-end gap-2">
          <button class="w-9 h-9 bg-transparent border-none text-xl cursor-pointer flex items-center justify-center shrink-0">😊</button>
          <textarea
            ref="textareaRef"
            v-model="inputText"
            class="flex-1 px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-[20px] text-sm text-white placeholder-gray-600 outline-none resize-none max-h-26 leading-snug focus:border-gold-400/30"
            placeholder="输入消息..."
            rows="1"
            @keydown.enter.prevent="sendMessage"
            @input="autoResize"
          />
          <button class="w-9 h-9 bg-transparent border-none text-xl cursor-pointer flex items-center justify-center shrink-0">📎</button>
          <UButton
            color="primary"
            size="sm"
            :disabled="!inputText.trim()"
            class="rounded-full font-bold shrink-0"
            @click="sendMessage"
          >
            发送
          </UButton>
        </div>
        <p class="text-[11px] text-gray-700 text-center mt-2">对话内容可能被用于服务质量改进</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FaqItem } from '~/generated/api/consumer_bff.pb'

definePageMeta({ layout: 'blank' })

const ticketApi = useTicketApi()
const toast = useToast()

const inputText = ref('')
const isTyping = ref(false)
const openFaq = ref(-1)
const chatArea = ref<HTMLElement>()
const textareaRef = ref<HTMLTextAreaElement>()

const quickActions = ['订单查询', '支付问题', '卡密问题', '退款咨询', '账户问题', '🎧 转人工客服']

// FAQ 从接口拉取
const faqs = ref<FaqItem[]>([])
const faqsLoading = ref(true)

const messages = ref<{ type: string; text: string; orderCard?: any }[]>([
  { type: 'bot', text: '请问您需要查询哪个订单？我可以帮您查看订单状态。' },
])

const toggleFaq = (idx: number) => { openFaq.value = openFaq.value === idx ? -1 : idx }

const sendMessage = () => {
  if (!inputText.value.trim()) return
  messages.value.push({ type: 'user', text: inputText.value })
  const query = inputText.value
  inputText.value = ''
  isTyping.value = true
  setTimeout(() => {
    isTyping.value = false
    if (query.includes('订单')) {
      messages.value.push({ type: 'bot', text: '您可以前往「我的订单」页面查看订单详情和状态，如需进一步帮助请继续说明问题。' })
    } else if (query.includes('退款')) {
      messages.value.push({ type: 'bot', text: '退款政策：未使用的卡密可在购买后24小时内申请退款。请进入订单详情页面点击「申请售后」按钮。' })
    } else {
      messages.value.push({ type: 'bot', text: '感谢您的咨询！我已记录您的问题，如需更详细的帮助，建议转接人工客服。' })
    }
    nextTick(() => { chatArea.value?.scrollTo({ top: chatArea.value.scrollHeight, behavior: 'smooth' }) })
  }, 1200)
}

/** 提交客服工单（转人工客服） */
async function submitTicket(content: string) {
  try {
    await ticketApi.createTicket({
      category: 'other',
      subject: '人工客服咨询',
      description: content,
      priority: '',
      orderNo: '',
    })
    messages.value.push({ type: 'system', text: '工单已提交，人工客服将尽快为您处理' })
    toast.add({ title: '工单已提交', color: 'success', icon: 'i-heroicons-check-circle' })
  } catch {
    messages.value.push({ type: 'bot', text: '转接人工客服失败，请稍后重试。' })
  }
}

const handleQuickAction = (action: string) => {
  if (action === '🎧 转人工客服') {
    messages.value.push({ type: 'system', text: '正在为您转接人工客服，请稍候...' })
    submitTicket('用户请求转人工客服')
    return
  }
  inputText.value = action
  sendMessage()
}

const autoResize = () => {
  nextTick(() => {
    const el = textareaRef.value
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight, 104) + 'px'
    }
  })
}

async function fetchFaqs() {
  faqsLoading.value = true
  try {
    const res = await ticketApi.getFaq()
    faqs.value = res.items ?? []
  } catch {
    // 接口失败时保留默认 FAQ
    faqs.value = [
      { question: '如何查看已购买的卡密？', answer: '进入「我的订单」页面，找到对应订单点击「查看详情」即可查看卡密信息。', category: 'card' },
      { question: '支付成功后多久可以收到卡密？', answer: '大部分商品支付成功后1-5分钟内即可收到卡密，少数商品可能需要10-30分钟。', category: 'payment' },
      { question: '卡密无法使用怎么办？', answer: '请先确认卡密是否对应当前商品，如仍无法使用请联系人工客服处理。', category: 'card' },
      { question: '如何申请退款？', answer: '未使用的卡密可在购买后24小时内申请退款，进入订单详情点击「申请售后」即可。', category: 'after-sale' },
    ]
  } finally {
    faqsLoading.value = false
  }
}

onMounted(() => {
  fetchFaqs()
})
</script>

<style>
@keyframes typingBounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-8px); }
}
.typing-dot {
  animation: typingBounce 1.4s infinite ease-in-out;
}
.animation-delay-200 {
  animation-delay: 0.2s;
}
.animation-delay-400 {
  animation-delay: 0.4s;
}
</style>
