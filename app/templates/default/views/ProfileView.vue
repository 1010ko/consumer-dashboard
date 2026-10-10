<template>
  <div class="flex flex-col gap-4">
    <PageHeader :title="$t('profile.title')" back="/" />

    <!-- Loading -->
    <template v-if="loading">
      <div class="skeleton h-24" />
      <div class="grid grid-cols-2 gap-3 tab:grid-cols-4">
        <div v-for="n in 4" :key="n" class="skeleton h-[72px]" />
      </div>
      <div class="skeleton h-72" />
      <div class="skeleton h-48" />
    </template>

    <!-- Error -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-14 text-center">
      <UIcon name="i-lucide-circle-alert" class="mb-3 size-8 text-n32" />
      <div class="text-sm font-bold text-fg">{{ error }}</div>
      <button class="btn btn--tonal btn--sm mt-5" @click="fetchData">{{ $t('profile.reload') }}</button>
    </div>

    <template v-else>
      <!-- ── Identity ─────────────────────────────────────────────────────── -->
      <section class="card flex flex-col gap-5 p-5 desk:flex-row desk:items-center desk:justify-between">
        <div class="flex min-w-0 items-center gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-xl font-extrabold text-ink">
            {{ avatarInitial }}
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="h-card truncate text-fg">{{ displayName }}</span>
              <span class="badge badge--accent">{{ profile?.memberLevel || 'VIP 1' }}</span>
            </div>
            <div class="mt-0.5 flex flex-wrap gap-x-3 text-sm text-n56">
              <span v-if="userEmail" class="truncate">{{ userEmail }}</span>
              <span v-if="userPhone" class="tabular-nums">{{ userPhone }}</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-5 gap-1 border-t border-n8 pt-4 min-[390px]:gap-2 desk:flex desk:gap-8 desk:border-0 desk:pt-0">
          <NuxtLink
            v-for="s in stats"
            :key="s.label"
            :to="s.to"
            class="group flex flex-col items-center no-underline desk:items-end"
          >
            <span class="text-lg font-extrabold tabular-nums tracking-tight text-fg transition-colors duration-150 group-hover:text-accent">{{ s.value }}</span>
            <span class="w-full truncate text-center text-[11px] font-semibold text-n56 min-[390px]:text-xs desk:text-right">{{ s.label }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- ── Account security ─────────────────────────────────────────────── -->
      <section class="card">
        <div class="flex items-center justify-between border-b border-n8 px-5 py-4">
          <div>
            <h2 class="h-card text-fg">{{ $t('profile.accountSecurity') }}</h2>
            <p class="text-xs font-semibold text-n56">{{ $t('profile.accountSecuritySub') }}</p>
          </div>
        </div>
        <div class="divide-y divide-n8">
          <!-- Login password -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.loginPassword') }}</div>
              <div class="text-xs text-n56">{{ $t('profile.loginPasswordTip') }}</div>
            </div>
            <div class="ml-auto flex items-center gap-3">
              <span class="text-sm font-semibold tracking-widest text-n72">••••••</span>
              <button class="btn btn--tonal btn--sm" @click="showChangePwdModal = true">{{ $t('profile.modify') }}</button>
            </div>
          </div>

          <!-- Payment password -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.payPassword') }}</div>
              <div class="text-xs text-n56">{{ hasPaymentPassword ? $t('profile.payPasswordSetDesc') : $t('profile.payPasswordUnsetDesc') }}</div>
            </div>
            <div class="ml-auto flex items-center gap-3">
              <span v-if="hasPaymentPassword" class="text-sm font-semibold tracking-widest text-n72">••••••</span>
              <button
                v-if="hasPaymentPassword"
                class="btn btn--tonal btn--sm"
                @click="showChangePayPwdModal = true"
              >
                {{ $t('profile.modify') }}
              </button>
              <button v-else class="btn btn--accent-soft btn--sm" @click="showSetPayPwdModal = true">
                {{ $t('profile.set') }}
              </button>
            </div>
          </div>

          <!-- Phone -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.phoneBinding') }}</div>
              <div class="text-xs text-n56">{{ userPhone ? $t('profile.bound') : $t('profile.unbound') }}</div>
            </div>
            <div class="ml-auto flex items-center gap-3">
              <span v-if="userPhone" class="text-sm font-semibold tabular-nums text-n72">{{ maskedPhone }}</span>
              <button class="btn btn--sm" :class="userPhone ? 'btn--ghost' : 'btn--tonal'" @click="showBindPhoneModal = true">
                {{ userPhone ? $t('profile.replace') : $t('profile.bind') }}
              </button>
            </div>
          </div>

          <!-- Email -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.emailBinding') }}</div>
              <div class="text-xs text-n56">{{ userEmail ? $t('profile.bound') : $t('profile.unbound') }}</div>
            </div>
            <div class="ml-auto flex items-center gap-3">
              <span v-if="userEmail" class="text-sm font-semibold text-n72">{{ maskedEmail }}</span>
              <button class="btn btn--sm" :class="userEmail ? 'btn--ghost' : 'btn--tonal'" @click="showBindEmailModal = true">
                {{ userEmail ? $t('profile.replace') : $t('profile.bind') }}
              </button>
            </div>
          </div>

        </div>
      </section>

      <!-- ── Receiving accounts ───────────────────────────────────────────── -->
      <section class="card">
        <div class="flex items-center justify-between gap-3 border-b border-n8 px-5 py-4">
          <div class="min-w-0">
            <h2 class="h-card text-fg">{{ $t('profile.receivingManagement') }}</h2>
            <p class="truncate text-xs font-semibold text-n56">{{ $t('profile.receivingManagementSub') }}</p>
          </div>
          <button class="btn btn--tonal btn--sm shrink-0 gap-1" @click="openAddReceiving">
            <UIcon name="i-lucide-plus" class="size-4" />
            {{ $t('profile.addReceiving') }}
          </button>
        </div>

        <div v-if="receivingAccountsLoading" class="flex flex-col gap-3 p-5">
          <div v-for="n in 2" :key="n" class="skeleton h-10" />
        </div>

        <div v-else-if="receivingAccountsList.length" class="divide-y divide-n8">
          <div
            v-for="acc in receivingAccountsList"
            :key="acc.id || acc.content"
            class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5"
          >
            <div class="min-w-[11rem] flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-bold text-fg">
                  {{ acc.label || (acc.accountType === 'email' ? $t('profile.receivingEmailLabel') : $t('profile.receivingPhoneLabel')) }}
                </span>
                <span v-if="acc.isDefault" class="badge badge--accent">{{ $t('profile.defaultBadge') }}</span>
              </div>
              <div class="text-xs text-n56">
                {{ acc.accountType === 'email' ? $t('profile.accountTypeEmail') : $t('profile.accountTypePhone') }}
              </div>
            </div>
            <div class="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
              <span class="text-sm font-semibold tabular-nums text-n72">{{ acc.content }}</span>
              <div class="flex items-center gap-1">
                <button
                  v-if="!acc.isDefault && acc.id"
                  class="btn btn--ghost btn--sm"
                  @click="handleSetDefaultReceivingAccount(acc.id)"
                >
                  {{ $t('profile.setDefault') }}
                </button>
                <button v-if="!acc.readOnly && acc.id" class="btn btn--ghost btn--sm" @click="openEditReceiving(acc)">
                  {{ $t('common.edit') }}
                </button>
                <button
                  v-if="!acc.readOnly && acc.id"
                  class="btn btn--ghost btn--sm text-red-hover hover:text-red-hover"
                  @click="handleDeleteReceivingAccount(acc.id)"
                >
                  {{ $t('profile.delete') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="flex flex-col items-center justify-center px-4 py-10 text-center">
          <UIcon name="i-lucide-inbox" class="mb-2 size-7 text-n32" />
          <div class="text-sm font-semibold text-n56">{{ $t('profile.noReceiving') }}</div>
        </div>
      </section>

      <!-- ── Services ─────────────────────────────────────────────────────── -->
      <section class="card">
        <div class="border-b border-n8 px-5 py-4">
          <h2 class="h-card text-fg">{{ $t('profile.groupTrading') }}</h2>
        </div>
        <div class="divide-y divide-n8">
          <button
            v-for="item in serviceItems"
            :key="item.label"
            class="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-n4"
            @click="item.action()"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-fg">
              <UIcon :name="item.icon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-fg">{{ item.label }}</div>
              <div class="truncate text-xs text-n56">{{ item.sub }}</div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
          </button>
          <NuxtLink
            :to="storeContext.path('/customer-service')"
            class="flex w-full items-center gap-4 px-5 py-3.5 no-underline transition-colors duration-150 hover:bg-n4"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-fg">
              <UIcon name="i-lucide-circle-help" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.helpCenter') }}</div>
              <div class="truncate text-xs text-n56">{{ $t('profile.helpCenterSub') }}</div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
          </NuxtLink>
        </div>
      </section>

      <!-- ── Recent History ────────────────────────────────────────────────── -->
      <section v-if="recentHistoryItems.length > 0" class="card p-5">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="flex size-7 items-center justify-center rounded-lg bg-accent-16 text-accent">
              <UIcon name="i-lucide-footprints" class="size-4" />
            </span>
            <h2 class="h-card text-fg">{{ $t('profile.recentHistoryTitle') }}</h2>
            <span class="text-xs font-semibold text-n56">({{ browseHistoryCount }})</span>
          </div>
          <NuxtLink
            :to="storeContext.path('/history')"
            class="flex items-center gap-1 text-xs font-bold text-accent transition-opacity hover:opacity-80 no-underline"
          >
            <span>{{ $t('profile.viewAllHistory') }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          </NuxtLink>
        </div>

        <div class="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 tab:grid-cols-4 desk:grid-cols-6">
          <NuxtLink
            v-for="item in recentHistoryItems"
            :key="item.productId"
            :to="storeContext.path(`/product-detail/${item.productId}`)"
            class="group flex flex-col overflow-hidden rounded-xl bg-n4 p-2 transition-all duration-200 hover:bg-n8 hover:-translate-y-0.5 no-underline"
          >
            <div class="relative aspect-square w-full overflow-hidden rounded-lg bg-n8">
              <img
                v-if="item.product?.coverImageUrl"
                :src="item.product.coverImageUrl"
                :alt="item.product.name"
                class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div v-else class="flex size-full items-center justify-center text-n32">
                <UIcon name="i-lucide-image" class="size-6" />
              </div>
            </div>
            <div class="mt-2 min-w-0">
              <div class="truncate text-xs font-bold text-fg group-hover:text-accent">
                {{ item.product?.name }}
              </div>
              <div class="mt-1 flex items-baseline justify-between text-xs">
                <span class="font-extrabold text-fg">
                  {{ formatHistoryPrice(item.product?.priceAmount, item.product?.priceCurrency) }}
                </span>
                <span class="text-[10px] text-n48">
                  {{ formatRelativeTime(item.browsedAt) }}
                </span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- ── Settings ─────────────────────────────────────────────────────── -->
      <section class="card">
        <div class="flex items-center justify-between gap-3 border-b border-n8 px-5 py-4">
          <h2 class="h-card text-fg">{{ $t('profile.systemSettings') }}</h2>
          <button class="btn btn--filled btn--sm shrink-0" @click="submitSaveSettings">{{ $t('profile.saveSettings') }}</button>
        </div>
        <div class="divide-y divide-n8">
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.languageSetting') }}</div>
              <div class="text-xs text-n56">{{ currentSelectedLangName }}</div>
            </div>
            <div class="relative ml-auto">
              <select v-model="settingsForm.language" class="field field--sm w-auto min-w-44 appearance-none pr-9">
                <option v-for="loc in availableLanguages" :key="loc.code" :value="loc.code">
                  {{ loc.name }} ({{ loc.code }})
                </option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>

          <div
            v-for="tg in toggleSettings"
            :key="tg.key"
            class="flex items-center justify-between gap-4 px-5 py-3.5"
          >
            <div class="min-w-0 flex-1 text-sm font-bold text-fg">{{ tg.label }}</div>
            <button
              type="button"
              role="switch"
              :aria-checked="settingsForm[tg.key]"
              class="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150"
              :class="settingsForm[tg.key] ? 'bg-accent' : 'bg-n12'"
              @click="settingsForm[tg.key] = !settingsForm[tg.key]"
            >
              <span
                class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-fg transition-transform duration-150"
                :class="settingsForm[tg.key] ? 'translate-x-5' : 'translate-x-0'"
              />
            </button>
          </div>
        </div>
      </section>

      <!-- ── Danger zone ──────────────────────────────────────────────────── -->
      <section class="card">
        <div class="border-b border-n8 px-5 py-4">
          <h2 class="h-card text-fg">{{ $t('profile.dangerZone') }}</h2>
        </div>
        <div class="divide-y divide-n8">
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-fg">{{ $t('profile.logout') }}</div>
              <div class="text-xs text-n56">{{ $t('profile.logoutConfirmSub') }}</div>
            </div>
            <button class="btn btn--tonal btn--sm ml-auto gap-1" @click="showLogoutConfirm = true">
              <UIcon name="i-lucide-log-out" class="size-4" />
              {{ $t('profile.logout') }}
            </button>
          </div>
        </div>
      </section>
    </template>

    <!-- ==================== MODALS ==================== -->

    <!-- Redeem management -->
    <UModal v-model:open="showRedeemModal" :title="$t('profile.redeemModalTitle')" :description="$t('profile.redeemDesc')">
      <template #body>
        <div class="flex flex-col gap-4">
          <div class="flex gap-2">
            <input
              v-model="redeemCode"
              type="text"
              class="field field--sm flex-1"
              :placeholder="$t('profile.redeemPlaceholder')"
              @keyup.enter="submitRedeemCode"
            />
            <button class="btn btn--filled btn--md shrink-0" @click="submitRedeemCode">{{ $t('profile.redeemBtn') }}</button>
          </div>

          <div class="tabs w-full">
            <button class="tab flex-1" :class="{ 'tab--active': redeemTab === 'available' }" @click="redeemTab = 'available'">
              {{ $t('profile.redeemAvailableTab', { count: redeemAvailableList.length }) }}
            </button>
            <button class="tab flex-1" :class="{ 'tab--active': redeemTab === 'history' }" @click="redeemTab = 'history'">
              {{ $t('profile.redeemHistoryTab') }}
            </button>
          </div>

          <div v-if="redeemTab === 'available'" class="flex max-h-72 flex-col gap-2 overflow-y-auto">
            <div v-for="item in redeemAvailableList" :key="item.id" class="surface flex items-center gap-3 p-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n12 text-fg">
                <UIcon :name="item.icon" class="size-5" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="truncate text-sm font-bold text-fg">{{ item.name }}</span>
                  <span class="badge" :class="item.type === 'direct' ? 'badge--green' : 'badge--accent'">
                    {{ item.type === 'direct' ? $t('profile.typeDirect') : $t('profile.typeCard') }}
                  </span>
                </div>
                <div class="truncate text-xs text-n56">{{ item.desc }}</div>
              </div>
              <button class="btn btn--tonal btn--sm shrink-0" @click="openDirectRecharge(item)">{{ $t('profile.useNow') }}</button>
            </div>
          </div>

          <div v-else class="max-h-72 overflow-y-auto">
            <table class="w-full text-left text-xs">
              <thead class="text-n56">
                <tr>
                  <th class="pb-2 font-bold">{{ $t('profile.redeemTime') }}</th>
                  <th class="pb-2 font-bold">{{ $t('profile.redeemProduct') }}</th>
                  <th class="pb-2 font-bold">{{ $t('profile.redeemType') }}</th>
                  <th class="pb-2 text-right font-bold">{{ $t('profile.redeemStatus') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-n8">
                <tr v-for="(h, idx) in redeemHistoryList" :key="idx">
                  <td class="py-2.5 tabular-nums text-n56">{{ h.time }}</td>
                  <td class="py-2.5 font-semibold text-fg">{{ h.name }}</td>
                  <td class="py-2.5">
                    <span class="badge" :class="h.type === 'direct' ? 'badge--green' : 'badge--accent'">
                      {{ h.type === 'direct' ? $t('profile.typeDirect') : $t('profile.typeCard') }}
                    </span>
                  </td>
                  <td class="py-2.5 text-right">
                    <span class="badge" :class="h.status === 'used' ? 'badge--green' : 'badge--neutral'">
                      {{ h.status === 'used' ? $t('profile.statusUsed') : $t('profile.statusExpired') }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Direct recharge -->
    <UModal
      v-model:open="showDirectRechargeModal"
      :title="$t('profile.useNowTitle', { name: activeRechargeItem?.name || '' })"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div class="flex flex-col gap-4">
          <div class="flex items-start gap-2 rounded-xl bg-yellow-16 p-3 text-xs font-semibold leading-4 text-yellow">
            <UIcon name="i-lucide-triangle-alert" class="mt-0.5 size-4 shrink-0" />
            <span>{{ $t('profile.directWarning') }}</span>
          </div>

          <div>
            <label class="label">{{ $t('profile.accountType') }} <span class="text-red-hover">*</span></label>
            <div class="tabs w-full">
              <button class="tab flex-1" :class="{ 'tab--active': rechargeForm.accountType === 'qq' }" @click="rechargeForm.accountType = 'qq'">
                {{ $t('profile.accountTypeQQ') }}
              </button>
              <button class="tab flex-1" :class="{ 'tab--active': rechargeForm.accountType === 'wechat' }" @click="rechargeForm.accountType = 'wechat'">
                {{ $t('profile.accountTypeWechat') }}
              </button>
            </div>
          </div>

          <div>
            <label class="label">{{ $t('profile.directAccountLabel') }} <span class="text-red-hover">*</span></label>
            <input v-model="rechargeForm.account" type="text" class="field" :placeholder="$t('profile.rechargePlaceholder')" />
          </div>

          <div>
            <label class="label">{{ $t('profile.gameRegion') }} <span class="text-red-hover">*</span></label>
            <div class="relative">
              <select v-model="rechargeForm.region" class="field appearance-none pr-10">
                <option value="ios-qq">{{ $t('profile.qqIos') }}</option>
                <option value="android-qq">{{ $t('profile.qqAndroid') }}</option>
                <option value="ios-wechat">{{ $t('profile.wechatIos') }}</option>
                <option value="android-wechat">{{ $t('profile.wechatAndroid') }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showDirectRechargeModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" @click="submitDirectRecharge">{{ $t('profile.confirmRecharge') }}</button>
      </template>
    </UModal>

    <!-- Transaction history -->
    <UModal v-model:open="showTxHistoryModal" :title="$t('profile.txHistory')" :description="$t('profile.txHistorySub')" :ui="{ content: 'max-w-xl' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div class="flex gap-2">
            <button
              v-for="filter in txFilters"
              :key="filter.key"
              class="chip h-8 px-3 text-xs"
              :class="{ 'chip--active': txFilter === filter.key }"
              @click="switchTxFilter(filter.key)"
            >
              {{ filter.label }}
            </button>
          </div>

          <div class="max-h-80 overflow-y-auto">
            <div v-if="txLoading" class="flex justify-center py-10">
              <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin text-n56" />
            </div>
            <table v-else-if="txList.length > 0" class="w-full text-left text-xs">
              <thead class="text-n56">
                <tr>
                  <th class="pb-2 font-bold">{{ $t('profile.txTime') }}</th>
                  <th class="pb-2 font-bold">{{ $t('profile.txType') }}</th>
                  <th class="pb-2 font-bold">{{ $t('profile.txAmount') }}</th>
                  <th class="pb-2 text-right font-bold">{{ $t('profile.txStatus') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-n8">
                <tr v-for="(tx, idx) in txList" :key="idx">
                  <td class="py-2.5 tabular-nums text-n56">{{ tx.time }}</td>
                  <td class="py-2.5 font-semibold text-fg">{{ tx.title }}</td>
                  <td class="py-2.5 font-extrabold tabular-nums tracking-tight" :class="tx.type === 'recharge' ? 'text-green' : 'text-fg'">{{ tx.amount }}</td>
                  <td class="py-2.5 text-right"><span class="badge badge--green">{{ $t('profile.txCompleted') }}</span></td>
                </tr>
              </tbody>
            </table>
            <div v-else class="flex flex-col items-center justify-center py-10 text-center">
              <UIcon name="i-lucide-receipt" class="mb-2 size-7 text-n32" />
              <div class="text-sm font-semibold text-n56">{{ $t('profile.noTxHistory') }}</div>
            </div>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Add / edit receiving account -->
    <UModal
      v-model:open="showAddReceivingModal"
      :title="editingReceivingId ? $t('profile.editReceivingModalTitle') : $t('profile.addReceivingModalTitle')"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.accountLabelTitle') }}</label>
            <input v-model="addReceivingForm.label" type="text" class="field" :placeholder="$t('profile.accountLabelPlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.accountTypeTitle') }}</label>
            <div class="relative">
              <select v-model="addReceivingForm.accountType" class="field appearance-none pr-10" :disabled="!!editingReceivingId">
                <option value="email">{{ $t('profile.accountTypeEmailOpt') }}</option>
                <option value="phone">{{ $t('profile.accountTypePhoneOpt') }}</option>
              </select>
              <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-n56" />
            </div>
          </div>
          <div>
            <label class="label">{{ $t('profile.accountContentTitle') }}</label>
            <input
              v-model="addReceivingForm.content"
              :type="addReceivingForm.accountType === 'email' ? 'email' : 'tel'"
              class="field"
              :placeholder="addReceivingForm.accountType === 'email' ? $t('profile.accountEmailPlaceholder') : $t('profile.accountPhonePlaceholder')"
              @keyup.enter="submitAddReceivingAccount"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showAddReceivingModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" @click="submitAddReceivingAccount">{{ $t('profile.submitSave') }}</button>
      </template>
    </UModal>

    <!-- Change login password -->
    <UModal v-model:open="showChangePwdModal" :title="$t('profile.changePassword')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.oldPassword') }}</label>
            <input v-model="changePwdForm.oldPassword" type="password" class="field" :placeholder="$t('profile.oldPasswordPlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.newPassword') }}</label>
            <input
              v-model="changePwdForm.newPassword"
              type="password"
              class="field"
              :placeholder="$t('profile.newPasswordPlaceholder')"
              @keyup.enter="submitChangePassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showChangePwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" @click="submitChangePassword">{{ $t('profile.submitChange') }}</button>
      </template>
    </UModal>

    <!-- Set payment password -->
    <UModal v-model:open="showSetPayPwdModal" :title="$t('profile.setPayPwdModalTitle')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.payPinLabel') }}</label>
            <input
              v-model="setPayPwdForm.password"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              class="field tracking-widest"
              :placeholder="$t('profile.enter6DigitPin')"
              @keyup.enter="submitSetPayPassword"
            />
          </div>
          <div>
            <label class="label">{{ $t('profile.confirmPayPinLabel') }}</label>
            <input
              v-model="setPayPwdForm.confirmPassword"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              class="field tracking-widest"
              :placeholder="$t('profile.confirm6DigitPin')"
              @keyup.enter="submitSetPayPassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showSetPayPwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" :disabled="setPayPwdLoading" @click="submitSetPayPassword">
          <UIcon v-if="setPayPwdLoading" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('profile.confirmSet') }}
        </button>
      </template>
    </UModal>

    <!-- Change payment password -->
    <UModal v-model:open="showChangePayPwdModal" :title="$t('profile.changePayPwdModalTitle')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.oldPayPinLabel') }}</label>
            <input
              v-model="changePayPwdForm.oldPassword"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              class="field tracking-widest"
              :placeholder="$t('profile.old6DigitPin')"
              @keyup.enter="submitChangePayPassword"
            />
          </div>
          <div>
            <label class="label">{{ $t('profile.newPayPinLabel') }}</label>
            <input
              v-model="changePayPwdForm.newPassword"
              type="password"
              maxlength="6"
              inputmode="numeric"
              pattern="[0-9]*"
              class="field tracking-widest"
              :placeholder="$t('profile.new6DigitPin')"
              @keyup.enter="submitChangePayPassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showChangePayPwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" :disabled="changePayPwdLoading" @click="submitChangePayPassword">
          <UIcon v-if="changePayPwdLoading" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          {{ $t('profile.confirmChange') }}
        </button>
      </template>
    </UModal>

    <!-- Bind / change phone -->
    <UModal
      v-model:open="showBindPhoneModal"
      :title="userPhone ? $t('profile.changeBindPhoneModalTitle') : $t('profile.bindPhoneModalTitle')"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.newPhoneLabel') }}</label>
            <input v-model="bindPhoneForm.phone" type="tel" class="field" :placeholder="$t('profile.phonePlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.smsCode') }}</label>
            <div class="flex gap-2">
              <input
                v-model="bindPhoneForm.code"
                type="text"
                inputmode="numeric"
                class="field flex-1"
                :placeholder="$t('profile.codePlaceholder')"
                @keyup.enter="submitBindPhone"
              />
              <button class="btn btn--tonal btn--lg shrink-0 tabular-nums" :disabled="phoneCodeCooldown > 0" @click="sendPhoneSmsCode">
                {{ phoneCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: phoneCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showBindPhoneModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" @click="submitBindPhone">{{ $t('profile.confirmBind') }}</button>
      </template>
    </UModal>

    <!-- Bind / change email -->
    <UModal
      v-model:open="showBindEmailModal"
      :title="userEmail ? $t('profile.changeBindEmailModalTitle') : $t('profile.bindEmailModalTitle')"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.newEmailLabel') }}</label>
            <input v-model="bindEmailForm.email" type="email" class="field" :placeholder="$t('profile.emailPlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.emailCode') }}</label>
            <div class="flex gap-2">
              <input
                v-model="bindEmailForm.code"
                type="text"
                inputmode="numeric"
                class="field flex-1"
                :placeholder="$t('profile.codePlaceholder')"
                @keyup.enter="submitBindEmail"
              />
              <button class="btn btn--tonal btn--lg shrink-0 tabular-nums" :disabled="emailCodeCooldown > 0" @click="sendEmailVerifyCode">
                {{ emailCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: emailCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showBindEmailModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" @click="submitBindEmail">{{ $t('profile.confirmBind') }}</button>
      </template>
    </UModal>

    <!-- Logout confirm -->
    <UModal v-model:open="showLogoutConfirm" :title="$t('profile.logoutConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <p class="text-sm font-bold text-fg">{{ $t('profile.logoutConfirmMessage') }}</p>
        <p class="mt-1 text-xs font-semibold leading-4 text-n56">{{ $t('profile.logoutConfirmSub') }}</p>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showLogoutConfirm = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1" @click="handleLogout">{{ $t('profile.confirmLogout') }}</button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProfilePageVM } from '~/composables/useProfilePage'

const props = defineProps<{ vm: ProfilePageVM }>()
const {
  availableLanguages, currentSelectedLangName, profile, loading, error, showRedeemModal, showDirectRechargeModal,
  showTxHistoryModal, receivingAccountsLoading, receivingAccountsList, showAddReceivingModal, editingReceivingId,
  addReceivingForm, showChangePwdModal, showSetPayPwdModal, showChangePayPwdModal, showBindPhoneModal,
  showBindEmailModal, hasPaymentPassword, setPayPwdLoading, changePayPwdLoading, phoneCodeCooldown, emailCodeCooldown,
  userPhone, userEmail, displayName, avatarInitial, maskedPhone, maskedEmail, stats, serviceItems, toggleSettings,
  txFilters, changePwdForm, setPayPwdForm, changePayPwdForm, bindPhoneForm, bindEmailForm, settingsForm, redeemCode,
  activeRechargeItem, rechargeForm, txFilter, txLoading, txList, browseHistoryCount, recentHistoryItems,
  formatHistoryPrice, formatRelativeTime, redeemAvailableList, redeemHistoryList, fetchData, switchTxFilter,
  submitRedeemCode, openDirectRecharge, submitDirectRecharge, submitChangePassword, submitSetPayPassword,
  submitChangePayPassword, sendPhoneSmsCode, submitBindPhone, sendEmailVerifyCode, submitBindEmail,
  submitSaveSettings, handleSetDefaultReceivingAccount, handleDeleteReceivingAccount, openAddReceiving,
  openEditReceiving, submitAddReceivingAccount, handleLogout,
} = toRefs(props.vm)

const storeContext = useStoreContext()

const redeemTab = ref<'available' | 'history'>('available')
const showLogoutConfirm = ref(false)
</script>
