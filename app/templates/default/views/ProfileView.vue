<template>
  <div>
    <MarketPageHead :title="$t('profile.title')" parent="/" />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col gap-4">
      <div class="skeleton h-40 rounded-lg" />
      <div class="skeleton h-28 rounded-lg" />
      <div class="grid gap-4 desk:grid-cols-2">
        <div class="skeleton h-72 rounded-lg" />
        <div class="skeleton h-72 rounded-lg" />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card flex flex-col items-center justify-center px-4 py-16 text-center">
      <span class="mk-status mk-status--error mb-4 h-14 w-14"><UIcon name="i-lucide-circle-alert" style="width: 26px; height: 26px" /></span>
      <div class="text-base font-semibold text-fg">{{ error }}</div>
      <button type="button" class="btn btn--outline btn--sm mt-5 h-10 rounded-lg px-5 desk:h-8" @click="fetchData">{{ $t('profile.reload') }}</button>
    </div>

    <div v-else class="mk-stagger flex flex-col gap-4">
      <!-- ── 身份卡：头像 + 名称 + 会员等级；下方订单/优惠券快捷入口 ── -->
      <section class="card overflow-hidden">
        <div class="flex items-center gap-4 px-5 py-5 desk:px-6" style="background: var(--mk-grad-soft)">
          <span class="mk-grad-badge h-14 w-14 text-xl font-bold desk:h-16 desk:w-16 desk:text-2xl">{{ avatarInitial }}</span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-lg font-semibold leading-7 text-fg desk:text-xl">{{ displayName }}</span>
              <NuxtLink v-if="memberLevelName" :to="storeContext.path('/member')" class="badge badge--accent gap-1 no-underline">
                <UIcon name="i-lucide-crown" style="width: 12px; height: 12px" />
                {{ memberLevelName }}
              </NuxtLink>
            </div>
            <div class="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-n56">
              <span v-if="userEmail" class="truncate">{{ userEmail }}</span>
              <span v-if="userPhone" class="tabular-nums">{{ userPhone }}</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-5 divide-x divide-n8 border-t border-n8">
          <NuxtLink
            v-for="(s, i) in stats"
            :key="s.label"
            :to="s.to"
            class="flex min-w-0 flex-col items-center gap-1 px-1 py-4 no-underline transition-colors duration-150 hover:bg-n2"
          >
            <span class="hidden text-n56 tab:block"><UIcon :name="statIcons[i] || 'i-lucide-receipt-text'" style="width: 20px; height: 20px" /></span>
            <span class="mk-price text-lg leading-6 desk:text-xl">{{ s.value }}</span>
            <span class="w-full truncate text-center text-xs text-n56">{{ s.label }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- ── 功能入口 ── -->
      <section class="card p-5 desk:p-6">
        <h2 class="mk-title">{{ $t('profile.groupTrading') }}</h2>
        <div class="mt-4 grid grid-cols-3 gap-2 tab:grid-cols-6">
          <button
            v-for="item in serviceItems"
            :key="item.label"
            type="button"
            class="group flex min-w-0 flex-col items-center gap-2 rounded-lg px-1 py-3 text-center transition-colors duration-150 hover:bg-n4"
            :title="item.sub"
            @click="item.action()"
          >
            <span class="flex h-11 w-11 items-center justify-center rounded-full bg-n4 text-fg ring-1 ring-inset ring-n8 transition-colors duration-150 group-hover:text-accent">
              <UIcon :name="item.icon" style="width: 20px; height: 20px" />
            </span>
            <span class="w-full truncate text-[13px] font-medium text-fg">{{ item.label }}</span>
            <span class="-mt-1.5 w-full truncate text-xs text-n56">{{ item.sub }}</span>
          </button>
          <NuxtLink
            :to="storeContext.path('/help')"
            class="group flex min-w-0 flex-col items-center gap-2 rounded-lg px-1 py-3 text-center no-underline transition-colors duration-150 hover:bg-n4"
            :title="$t('profile.helpCenterSub')"
          >
            <span class="flex h-11 w-11 items-center justify-center rounded-full bg-n4 text-fg ring-1 ring-inset ring-n8">
              <UIcon name="i-lucide-circle-help" style="width: 20px; height: 20px" />
            </span>
            <span class="w-full truncate text-[13px] font-medium text-fg">{{ $t('profile.helpCenter') }}</span>
            <span class="-mt-1.5 w-full truncate text-xs text-n56">{{ $t('profile.helpCenterSub') }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- ── 最近浏览 ── -->
      <section v-if="recentHistoryItems.length > 0" class="card p-5 desk:p-6">
        <div class="mb-4 flex items-center justify-between gap-4">
          <h2 class="mk-title">
            {{ $t('profile.recentHistoryTitle') }}
            <span class="text-sm font-normal text-n56">({{ browseHistoryCount }})</span>
          </h2>
          <NuxtLink :to="storeContext.path('/history')" class="-my-2.5 flex shrink-0 items-center gap-0.5 py-2.5 no-underline">
            <span class="mk-link">{{ $t('profile.viewAllHistory') }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-4 text-n56" />
          </NuxtLink>
        </div>
        <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6">
          <NuxtLink
            v-for="item in recentHistoryItems"
            :key="item.productId"
            :to="storeContext.path(`/product-detail/${item.productId}`)"
            class="mk-card no-underline"
          >
            <MarketThumb :src="item.product?.coverImageUrl" :name="item.product?.name" class="aspect-square w-full" text-class="text-2xl" />
            <div class="flex flex-col gap-1 p-2.5">
              <div class="truncate text-[13px] font-medium text-fg">{{ item.product?.name }}</div>
              <div class="flex items-baseline justify-between gap-1">
                <span class="mk-price truncate text-sm">{{ formatHistoryPrice(item.product?.priceAmount, item.product?.priceCurrency) }}</span>
                <span class="shrink-0 text-[11px] text-n56">{{ formatRelativeTime(item.browsedAt) }}</span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>

      <div class="grid items-start gap-4 desk:grid-cols-2">
        <div class="flex flex-col gap-4">
          <!-- ── 账号安全 ── -->
          <section class="card">
            <div class="border-b border-n8 px-5 py-4">
              <h2 class="mk-title">{{ $t('profile.accountSecurity') }}</h2>
              <p class="mt-1 text-[13px] text-n56">{{ $t('profile.accountSecuritySub') }}</p>
            </div>
            <div class="divide-y divide-n8">
              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[11rem] flex-1">
                  <div class="text-sm font-medium text-fg">{{ $t('profile.loginPassword') }}</div>
                  <div class="text-xs text-n56">{{ $t('profile.loginPasswordTip') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span class="text-sm tracking-widest text-n56">••••••</span>
                  <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg desk:h-8" @click="showChangePwdModal = true">{{ $t('profile.modify') }}</button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[11rem] flex-1">
                  <div class="text-sm font-medium text-fg">{{ $t('profile.payPassword') }}</div>
                  <div class="text-xs text-n56">{{ hasPaymentPassword ? $t('profile.payPasswordSetDesc') : $t('profile.payPasswordUnsetDesc') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span v-if="hasPaymentPassword" class="text-sm tracking-widest text-n56">••••••</span>
                  <button
                    v-if="hasPaymentPassword"
                    type="button"
                    class="btn btn--outline btn--sm h-10 rounded-lg desk:h-8"
                    @click="showChangePayPwdModal = true"
                  >
                    {{ $t('profile.modify') }}
                  </button>
                  <button v-else type="button" class="btn btn--filled btn--sm h-10 rounded-lg desk:h-8" @click="showSetPayPwdModal = true">
                    {{ $t('profile.set') }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[11rem] flex-1">
                  <div class="text-sm font-medium text-fg">{{ $t('profile.phoneBinding') }}</div>
                  <div class="text-xs text-n56">{{ userPhone ? $t('profile.bound') : $t('profile.unbound') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span v-if="userPhone" class="text-sm tabular-nums text-n72">{{ maskedPhone }}</span>
                  <button type="button" class="btn btn--outline btn--sm h-10 rounded-lg desk:h-8" @click="showBindPhoneModal = true">
                    {{ userPhone ? $t('profile.replace') : $t('profile.bind') }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[11rem] flex-1">
                  <div class="text-sm font-medium text-fg">{{ $t('profile.emailBinding') }}</div>
                  <div class="text-xs text-n56">{{ userEmail ? $t('profile.bound') : $t('profile.unbound') }}</div>
                </div>
                <div class="ml-auto flex min-w-0 items-center gap-3">
                  <span v-if="userEmail" class="truncate text-sm text-n72">{{ maskedEmail }}</span>
                  <button type="button" class="btn btn--outline btn--sm h-10 shrink-0 rounded-lg desk:h-8" @click="showBindEmailModal = true">
                    {{ userEmail ? $t('profile.replace') : $t('profile.bind') }}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- ── 收货账号 ── -->
          <section class="card">
            <div class="flex items-center justify-between gap-3 border-b border-n8 px-5 py-4">
              <div class="min-w-0">
                <h2 class="mk-title">{{ $t('profile.receivingManagement') }}</h2>
                <p class="mt-1 truncate text-[13px] text-n56">{{ $t('profile.receivingManagementSub') }}</p>
              </div>
              <button type="button" class="btn btn--outline btn--sm h-10 shrink-0 gap-1 rounded-lg desk:h-8" @click="openAddReceiving">
                <UIcon name="i-lucide-plus" class="size-4" />
                {{ $t('profile.addReceiving') }}
              </button>
            </div>

            <div v-if="receivingAccountsLoading" class="flex flex-col gap-3 p-5">
              <div v-for="n in 2" :key="n" class="skeleton h-10 rounded-md" />
            </div>

            <div v-else-if="receivingAccountsList.length" class="divide-y divide-n8">
              <div
                v-for="acc in receivingAccountsList"
                :key="acc.id || acc.content"
                class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5"
              >
                <div class="min-w-[11rem] flex-1">
                  <div class="flex items-center gap-2">
                    <span class="truncate text-sm font-medium text-fg">
                      {{ acc.label || (acc.accountType === 'email' ? $t('profile.receivingEmailLabel') : $t('profile.receivingPhoneLabel')) }}
                    </span>
                    <span v-if="acc.isDefault" class="badge badge--accent">{{ $t('profile.defaultBadge') }}</span>
                  </div>
                  <div class="truncate text-xs text-n56">
                    {{ acc.accountType === 'email' ? $t('profile.accountTypeEmail') : $t('profile.accountTypePhone') }}
                    · <span class="tabular-nums text-n72">{{ acc.content }}</span>
                  </div>
                </div>
                <div class="ml-auto flex items-center gap-1">
                  <button
                    v-if="!acc.isDefault && acc.id"
                    type="button"
                    class="btn btn--ghost btn--sm h-10 rounded-lg desk:h-8"
                    @click="handleSetDefaultReceivingAccount(acc.id)"
                  >
                    {{ $t('profile.setDefault') }}
                  </button>
                  <button v-if="!acc.readOnly && acc.id" type="button" class="btn btn--ghost btn--sm h-10 rounded-lg desk:h-8" @click="openEditReceiving(acc)">
                    {{ $t('common.edit') }}
                  </button>
                  <button
                    v-if="!acc.readOnly && acc.id"
                    type="button"
                    class="btn btn--ghost btn--sm h-10 rounded-lg text-red hover:text-red-hover desk:h-8"
                    @click="handleDeleteReceivingAccount(acc.id)"
                  >
                    {{ $t('profile.delete') }}
                  </button>
                </div>
              </div>
            </div>

            <div v-else class="flex flex-col items-center justify-center px-4 py-10 text-center">
              <span class="mk-status mk-status--muted mb-3 h-11 w-11"><UIcon name="i-lucide-inbox" style="width: 20px; height: 20px" /></span>
              <div class="text-sm text-n56">{{ $t('profile.noReceiving') }}</div>
            </div>
          </section>
        </div>

        <div class="flex flex-col gap-4">
          <!-- ── 系统设置 ── -->
          <section class="card">
            <div class="flex items-center justify-between gap-3 border-b border-n8 px-5 py-4">
              <h2 class="mk-title">{{ $t('profile.systemSettings') }}</h2>
              <button type="button" class="btn btn--filled btn--sm h-10 shrink-0 rounded-lg px-4 desk:h-8" @click="submitSaveSettings">{{ $t('profile.saveSettings') }}</button>
            </div>
            <div class="divide-y divide-n8">
              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[9rem] flex-1">
                  <div class="text-sm font-medium text-fg">{{ $t('profile.languageSetting') }}</div>
                  <div class="text-xs text-n56">{{ currentSelectedLangName }}</div>
                </div>
                <div class="relative ml-auto">
                  <select v-model="settingsForm.language" class="field field--sm h-10 w-auto min-w-44 appearance-none rounded-lg pr-9 desk:h-[34px]">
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
                <div class="min-w-0 flex-1 text-sm font-medium text-fg">{{ tg.label }}</div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="settingsForm[tg.key]"
                  class="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150"
                  :class="settingsForm[tg.key] ? 'bg-accent' : 'bg-n16'"
                  @click="settingsForm[tg.key] = !settingsForm[tg.key]"
                >
                  <span
                    class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150"
                    :class="settingsForm[tg.key] ? 'translate-x-5' : 'translate-x-0'"
                  />
                </button>
              </div>
            </div>
          </section>

          <!-- ── 退出登录 ── -->
          <section class="card">
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4">
              <div class="min-w-[11rem] flex-1">
                <h2 class="text-sm font-medium text-fg">{{ $t('profile.dangerZone') }}</h2>
                <div class="text-xs text-n56">{{ $t('profile.logoutConfirmSub') }}</div>
              </div>
              <button type="button" class="btn btn--outline btn--sm ml-auto h-10 gap-1 rounded-lg desk:h-8" @click="showLogoutConfirm = true">
                <UIcon name="i-lucide-log-out" class="size-4" />
                {{ $t('profile.logout') }}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>

    <!-- ==================== MODALS ==================== -->

    <!-- Transaction history -->
    <UModal v-model:open="showTxHistoryModal" :title="$t('profile.txHistory')" :description="$t('profile.txHistorySub')" :ui="{ content: 'max-w-xl' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div class="flex gap-2">
            <button
              v-for="filter in txFilters"
              :key="filter.key"
              type="button" class="chip h-8 px-3 text-xs"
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
                  <th class="pb-2 font-medium">{{ $t('profile.txTime') }}</th>
                  <th class="pb-2 font-medium">{{ $t('profile.txType') }}</th>
                  <th class="pb-2 font-medium">{{ $t('profile.txAmount') }}</th>
                  <th class="pb-2 text-right font-medium">{{ $t('profile.txStatus') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-n8">
                <tr v-for="(tx, idx) in txList" :key="idx">
                  <td class="py-2.5 tabular-nums text-n56">{{ tx.time }}</td>
                  <td class="py-2.5 font-medium text-fg">{{ tx.title }}</td>
                  <td class="py-2.5 font-semibold tabular-nums" :class="tx.type === 'recharge' ? 'text-green' : 'text-fg'">{{ tx.amount }}</td>
                  <td class="py-2.5 text-right"><span class="badge badge--green">{{ $t('profile.txCompleted') }}</span></td>
                </tr>
              </tbody>
            </table>
            <div v-else class="flex flex-col items-center justify-center py-10 text-center">
              <UIcon name="i-lucide-receipt" class="mb-2 size-7 text-n32" />
              <div class="text-sm text-n56">{{ $t('profile.noTxHistory') }}</div>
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
            <input v-model="addReceivingForm.label" type="text" class="field h-11 rounded-lg" :placeholder="$t('profile.accountLabelPlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.accountTypeTitle') }}</label>
            <div class="relative">
              <select v-model="addReceivingForm.accountType" class="field h-11 rounded-lg appearance-none pr-10" :disabled="!!editingReceivingId">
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
              class="field h-11 rounded-lg"
              :placeholder="addReceivingForm.accountType === 'email' ? $t('profile.accountEmailPlaceholder') : $t('profile.accountPhonePlaceholder')"
              @keyup.enter="submitAddReceivingAccount"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showAddReceivingModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" @click="submitAddReceivingAccount">{{ $t('profile.submitSave') }}</button>
      </template>
    </UModal>

    <!-- Change login password -->
    <UModal v-model:open="showChangePwdModal" :title="$t('profile.changePassword')" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <label class="label">{{ $t('profile.oldPassword') }}</label>
            <input v-model="changePwdForm.oldPassword" type="password" class="field h-11 rounded-lg" :placeholder="$t('profile.oldPasswordPlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.newPassword') }}</label>
            <input
              v-model="changePwdForm.newPassword"
              type="password"
              class="field h-11 rounded-lg"
              :placeholder="$t('profile.newPasswordPlaceholder')"
              @keyup.enter="submitChangePassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showChangePwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" @click="submitChangePassword">{{ $t('profile.submitChange') }}</button>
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
              class="field h-11 rounded-lg tracking-widest"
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
              class="field h-11 rounded-lg tracking-widest"
              :placeholder="$t('profile.confirm6DigitPin')"
              @keyup.enter="submitSetPayPassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showSetPayPwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" :disabled="setPayPwdLoading" @click="submitSetPayPassword">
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
              class="field h-11 rounded-lg tracking-widest"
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
              class="field h-11 rounded-lg tracking-widest"
              :placeholder="$t('profile.new6DigitPin')"
              @keyup.enter="submitChangePayPassword"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showChangePayPwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" :disabled="changePayPwdLoading" @click="submitChangePayPassword">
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
            <input v-model="bindPhoneForm.phone" type="tel" class="field h-11 rounded-lg" :placeholder="$t('profile.phonePlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.smsCode') }}</label>
            <div class="flex gap-2">
              <input
                v-model="bindPhoneForm.code"
                type="text"
                inputmode="numeric"
                class="field h-11 rounded-lg flex-1"
                :placeholder="$t('profile.codePlaceholder')"
                @keyup.enter="submitBindPhone"
              />
              <button class="btn btn--outline btn--md h-11 shrink-0 rounded-lg tabular-nums" :disabled="phoneCodeCooldown > 0" @click="sendPhoneSmsCode">
                {{ phoneCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: phoneCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showBindPhoneModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" @click="submitBindPhone">{{ $t('profile.confirmBind') }}</button>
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
            <input v-model="bindEmailForm.email" type="email" class="field h-11 rounded-lg" :placeholder="$t('profile.emailPlaceholder')" />
          </div>
          <div>
            <label class="label">{{ $t('profile.emailCode') }}</label>
            <div class="flex gap-2">
              <input
                v-model="bindEmailForm.code"
                type="text"
                inputmode="numeric"
                class="field h-11 rounded-lg flex-1"
                :placeholder="$t('profile.codePlaceholder')"
                @keyup.enter="submitBindEmail"
              />
              <button class="btn btn--outline btn--md h-11 shrink-0 rounded-lg tabular-nums" :disabled="emailCodeCooldown > 0" @click="sendEmailVerifyCode">
                {{ emailCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: emailCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showBindEmailModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" @click="submitBindEmail">{{ $t('profile.confirmBind') }}</button>
      </template>
    </UModal>

    <!-- Logout confirm -->
    <UModal v-model:open="showLogoutConfirm" :title="$t('profile.logoutConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <p class="text-sm font-medium text-fg">{{ $t('profile.logoutConfirmMessage') }}</p>
        <p class="mt-1 text-[13px] leading-5 text-n56">{{ $t('profile.logoutConfirmSub') }}</p>
      </template>
      <template #footer>
        <button class="btn btn--outline btn--md flex-1 rounded-lg" @click="showLogoutConfirm = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--filled btn--md flex-1 rounded-lg" @click="handleLogout">{{ $t('profile.confirmLogout') }}</button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProfilePageVM } from '~/composables/useProfilePage'
import MarketPageHead from '../components/MarketPageHead.vue'
import MarketThumb from '../components/MarketThumb.vue'

const props = defineProps<{ vm: ProfilePageVM }>()
const {
  availableLanguages, currentSelectedLangName, loading, error,
  showTxHistoryModal, receivingAccountsLoading, receivingAccountsList, showAddReceivingModal, editingReceivingId,
  addReceivingForm, showChangePwdModal, showSetPayPwdModal, showChangePayPwdModal, showBindPhoneModal,
  showBindEmailModal, hasPaymentPassword, setPayPwdLoading, changePayPwdLoading, phoneCodeCooldown, emailCodeCooldown,
  userPhone, userEmail, displayName, avatarInitial, maskedPhone, maskedEmail, stats, serviceItems, toggleSettings,
  txFilters, changePwdForm, setPayPwdForm, changePayPwdForm, bindPhoneForm, bindEmailForm, settingsForm,
  txFilter, txLoading, txList, browseHistoryCount, recentHistoryItems, memberLevelName,
  formatHistoryPrice, formatRelativeTime, fetchData, switchTxFilter,
  submitChangePassword, submitSetPayPassword,
  submitChangePayPassword, sendPhoneSmsCode, submitBindPhone, sendEmailVerifyCode, submitBindEmail,
  submitSaveSettings, handleSetDefaultReceivingAccount, handleDeleteReceivingAccount, openAddReceiving,
  openEditReceiving, submitAddReceivingAccount, handleLogout,
} = toRefs(props.vm)

const storeContext = useStoreContext()

const showLogoutConfirm = ref(false)

// 快捷入口图标，与 stats 顺序一一对应（优惠券 / 全部订单 / 待付款 / 处理中 / 已完成）
const statIcons = ['i-lucide-ticket-percent', 'i-lucide-receipt-text', 'i-lucide-wallet', 'i-lucide-package', 'i-lucide-circle-check']
</script>
