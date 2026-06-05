<template>
  <div class="min-h-screen bg-dark-800">
    <PageHeader title="购物车" back="/products" />

    <!-- Content -->
    <div class="max-w-225 mx-auto px-5 pt-5 pb-30">

      <!-- Toolbar -->
      <div v-if="items.length > 0" class="flex items-center justify-between px-5 py-4 bg-white/3 border border-white/6 rounded-2xl mb-4">
        <label class="flex items-center gap-2.5 cursor-pointer">
          <UCheckbox
            v-model="allSelectedModel"
            :ui="{
              base: 'w-[22px] h-[22px] rounded-md border-2 border-white/20 data-[state=checked]:bg-gold-400 data-[state=checked]:border-gold-400 data-[state=checked]:text-dark-800',
            }"
          />
          <span class="text-sm text-gray-300 font-medium">全选</span>
        </label>
        <UButton
          label="清空已选"
          variant="outline"
          size="xs"
          color="error"
          class="border-red-500/20 text-red-400 hover:bg-red-500/10"
          @click="clearSelected"
        />
      </div>

      <!-- Cart List -->
      <div v-if="items.length > 0" class="flex flex-col gap-3 mb-5">
        <div
          v-for="item in items"
          :key="item.productId"
          class="flex gap-4 p-5 bg-white/3 border border-white/6 rounded-2xl"
        >
          <!-- Item Checkbox -->
          <div class="flex items-start pt-1">
            <UCheckbox
              :model-value="selected.includes(item.productId)"
              :ui="{
                base: 'w-[22px] h-[22px] rounded-md border-2 border-white/20 data-[state=checked]:bg-gold-400 data-[state=checked]:border-gold-400 data-[state=checked]:text-dark-800',
              }"
              @update:model-value="toggleItem(item.productId)"
            />
          </div>

          <!-- Item Image -->
          <div class="w-25 h-25 rounded-xl overflow-hidden shrink-0 bg-white/5 flex items-center justify-center">
            <img :src="item.image" :alt="item.name" class="w-full h-full object-cover" />
          </div>

          <!-- Item Info -->
          <div class="flex-1 min-w-0 flex flex-col gap-2">
            <div class="text-[15px] font-semibold text-white">{{ item.name }}</div>
            <div
              v-if="item.game"
              class="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-500/15 border border-indigo-500/30 rounded-md text-[11px] text-indigo-400 font-semibold w-fit"
            >
              🎮 {{ item.game }}
            </div>
            <div class="flex items-center justify-between mt-1">
              <!-- Quantity Control -->
              <div class="flex items-center gap-2 bg-white/3 border border-white/10 rounded-lg p-1">
                <UButton
                  icon="i-heroicons-minus"
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  :disabled="item.quantity <= 1"
                  class="min-w-11 min-h-11 rounded-md flex items-center justify-center text-white hover:bg-gold-400/15 hover:text-gold-400 disabled:opacity-30"
                  @click="updateQty(item, -1)"
                />
                <span class="text-[15px] font-bold min-w-7 text-center text-white">{{ item.quantity }}</span>
                <UButton
                  icon="i-heroicons-plus"
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  class="min-w-11 min-h-11 rounded-md flex items-center justify-center text-white hover:bg-gold-400/15 hover:text-gold-400"
                  @click="updateQty(item, 1)"
                />
              </div>

              <!-- Price + Delete -->
              <div class="text-right">
                <div class="text-lg font-extrabold text-gold-400">${{ (item.price * item.quantity).toFixed(2) }}</div>
                <UButton
                  label="删除"
                  variant="outline"
                  size="xs"
                  color="error"
                  class="mt-1.5 px-3 py-0.5 text-xs border-red-500/20 text-red-400 hover:bg-red-500/10"
                  @click="removeItem(item.productId)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="text-center py-20 bg-white/2 border border-dashed border-white/10 rounded-[20px]">
        <div class="text-[80px] mb-5 opacity-50">🛒</div>
        <div class="text-xl font-bold text-gray-400 mb-3">购物车是空的</div>
        <div class="text-sm text-gray-600 mb-6">快去挑选心仪的商品吧！</div>
        <NuxtLink to="/products" class="inline-flex items-center gap-2 no-underline">
          <UButton
            label="→ 去逛逛 ←"
            size="lg"
            class="bg-linear-to-br from-gold-400 to-gold-500 text-dark-800 font-extrabold rounded-2xl px-7"
          />
        </NuxtLink>
      </div>
    </div>

    <!-- Checkout Bar -->
    <div v-if="items.length > 0" class="fixed bottom-0 left-0 right-0 bg-dark-700/95 backdrop-blur-xl border-t border-white/8 px-5 py-4 z-90 shadow-[0_-4px_24px_rgba(0,0,0,0.4)]">
      <div class="max-w-[900px] mx-auto flex items-center gap-4">
        <!-- Select All -->
        <label class="flex items-center gap-2 cursor-pointer text-sm text-gray-300 shrink-0">
          <UCheckbox
            v-model="allSelectedModel"
            :ui="{
              base: 'w-[22px] h-[22px] rounded-md border-2 border-white/20 data-[state=checked]:bg-gold-400 data-[state=checked]:border-gold-400 data-[state=checked]:text-dark-800',
            }"
          />
          <span>全选</span>
        </label>

        <!-- Price -->
        <div class="flex-1 flex items-baseline gap-1.5">
          <span class="text-sm text-gray-400">合计:</span>
          <span class="text-2xl font-extrabold text-gold-400">${{ total.toFixed(2) }}</span>
          <span class="text-xs text-gray-500">(已选{{ selectedCount }}件)</span>
        </div>

        <!-- Checkout Button -->
        <button
          :disabled="selectedCount === 0"
          class="h-12 px-8 bg-gradient-to-br from-gold-400 to-gold-500 text-dark-800 font-extrabold rounded-2xl text-sm cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(255,215,0,0.35)] transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none shrink-0"
          @click="navigateTo('/order-confirm')"
        >
          结算 ({{ selectedCount }})
        </button>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blank' })
const { cartItems } = useMockData()
const items = ref([...cartItems])
const selected = ref<string[]>(items.value.map(i => i.productId))

const allSelected = computed(() => items.value.length > 0 && selected.value.length === items.value.length)
const selectedCount = computed(() => items.value.filter(i => selected.value.includes(i.productId)).reduce((sum, i) => sum + i.quantity, 0))
const total = computed(() => items.value.filter(i => selected.value.includes(i.productId)).reduce((sum, i) => sum + i.price * i.quantity, 0))

const allSelectedModel = computed({
  get: () => allSelected.value,
  set: () => toggleSelectAll(),
})

const toggleItem = (id: string) => {
  const idx = selected.value.indexOf(id)
  if (idx >= 0) selected.value.splice(idx, 1)
  else selected.value.push(id)
}
const toggleSelectAll = () => {
  if (allSelected.value) selected.value = []
  else selected.value = items.value.map(i => i.productId)
}
const updateQty = (item: any, delta: number) => {
  item.quantity = Math.max(1, item.quantity + delta)
}
const removeItem = (id: string) => {
  items.value = items.value.filter(i => i.productId !== id)
  selected.value = selected.value.filter(s => s !== id)
}
const clearSelected = () => {
  items.value = items.value.filter(i => !selected.value.includes(i.productId))
  selected.value = []
}
</script>
