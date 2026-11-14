<template>
  <div class="flex flex-col gap-4">
    <ArcadePageHead :title="$t('profile.title')" back="/" />

    <!-- 加载中 -->
    <template v-if="loading">
      <div class="skeleton h-40 rounded-xl" />
      <div class="skeleton h-72 rounded-xl" />
      <div class="skeleton h-48 rounded-xl" />
    </template>

    <!-- 出错 -->
    <div v-else-if="error" class="ac-panel flex flex-col items-center justify-center px-4 py-14 text-center">
      <span class="ac-status ac-status--error mb-3 h-12 w-12"><UIcon name="i-lucide-circle-alert" style="width: 24px; height: 24px" /></span>
      <div class="text-sm font-bold">{{ error }}</div>
      <button type="button" class="ac-btn ac-btn--primary ac-btn--sm mt-5" @click="fetchData">{{ $t('profile.reload') }}</button>
    </div>

    <template v-else>
      <!-- 身份卡：紫色头部 + 白色统计条 -->
      <section class="ac-panel overflow-hidden">
        <div class="flex items-center gap-4 px-5 py-5" style="background: linear-gradient(120deg, #6242fc 0%, #8b3dd9 100%); color: #fff">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-xl font-bold" style="color: #6242fc">
            {{ avatarInitial }}
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="truncate text-lg font-bold">{{ displayName }}</span>
              <NuxtLink
                v-if="memberLevelName"
                :to="storeContext.path('/member')"
                class="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-semibold no-underline"
                style="background: rgb(255 255 255 / 0.2)"
              >
                <UIcon name="i-lucide-crown" style="width: 12px; height: 12px; color: #fff" />
                <span style="color: #fff">{{ memberLevelName }}</span>
              </NuxtLink>
            </div>
            <div class="mt-0.5 flex flex-wrap gap-x-3 text-sm" style="color: rgb(255 255 255 / 0.82)">
              <span v-if="userEmail" class="truncate">{{ userEmail }}</span>
              <span v-if="userPhone" class="tabular-nums">{{ userPhone }}</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-5 divide-x divide-[color:var(--ac-step-line)]">
          <NuxtLink
            v-for="s in stats"
            :key="s.label"
            :to="s.to"
            class="group flex flex-col items-center px-1 py-3.5 no-underline transition-colors duration-150 hover:bg-[#f6f3ff]"
          >
            <span class="text-lg font-bold tabular-nums transition-colors duration-150 group-hover:text-accent" style="color: var(--ac-step-ink)">{{ s.value }}</span>
            <span class="ac-muted w-full truncate text-center text-xs">{{ s.label }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- 交易与服务：图标入口网格 -->
      <section class="ac-panel p-4 tab:p-5">
        <h2 class="mb-3 text-base font-bold">{{ $t('profile.groupTrading') }}</h2>
        <div class="grid grid-cols-3 gap-2 tab:grid-cols-6">
          <button
            v-for="item in serviceItems"
            :key="item.label"
            type="button"
            class="flex flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-center transition-colors duration-150 hover:bg-[#f6f3ff]"
            @click="item.action()"
          >
            <span class="flex h-11 w-11 items-center justify-center rounded-full" style="background: #f1edff; color: #6242fc">
              <UIcon :name="item.icon" style="width: 22px; height: 22px" />
            </span>
            <span class="w-full truncate text-[13px] font-semibold">{{ item.label }}</span>
            <span class="ac-muted w-full truncate text-[11px]">{{ item.sub }}</span>
          </button>
          <NuxtLink
            :to="storeContext.path('/help')"
            class="flex flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-center no-underline transition-colors duration-150 hover:bg-[#f6f3ff]"
          >
            <span class="flex h-11 w-11 items-center justify-center rounded-full" style="background: #f1edff; color: #6242fc">
              <UIcon name="i-lucide-circle-help" style="width: 22px; height: 22px" />
            </span>
            <span class="w-full truncate text-[13px] font-semibold" style="color: var(--ac-step-ink)">{{ $t('profile.helpCenter') }}</span>
            <span class="ac-muted w-full truncate text-[11px]">{{ $t('profile.helpCenterSub') }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- 最近足迹 -->
      <section v-if="recentHistoryItems.length > 0" class="ac-panel p-4 tab:p-5">
        <div class="mb-3 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-footprints" style="width: 18px; height: 18px; color: #6242fc" />
            <h2 class="text-base font-bold">{{ $t('profile.recentHistoryTitle') }}</h2>
            <span class="ac-muted text-xs">({{ browseHistoryCount }})</span>
          </div>
          <NuxtLink :to="storeContext.path('/history')" class="flex items-center gap-0.5 text-sm font-semibold no-underline">
            <span style="color: #6242fc">{{ $t('profile.viewAllHistory') }}</span>
            <UIcon name="i-lucide-chevron-right" style="width: 16px; height: 16px; color: #6242fc" />
          </NuxtLink>
        </div>

        <div class="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6">
          <NuxtLink
            v-for="item in recentHistoryItems"
            :key="item.productId"
            :to="storeContext.path(`/product-detail/${item.productId}`)"
            class="group flex flex-col no-underline"
          >
            <ArcadeThumb :src="item.product?.coverImageUrl" :name="item.product?.name" class="aspect-square w-full rounded-lg" text-class="text-3xl" />
            <div class="mt-1.5 min-w-0">
              <div class="truncate text-[13px] font-semibold transition-colors group-hover:text-accent" style="color: var(--ac-step-ink)">{{ item.product?.name }}</div>
              <div class="mt-0.5 flex items-baseline justify-between gap-1 text-xs">
                <span class="font-bold tabular-nums" style="color: var(--ac-price)">{{ formatHistoryPrice(item.product?.priceAmount, item.product?.priceCurrency) }}</span>
                <span class="ac-muted truncate text-[11px]">{{ formatRelativeTime(item.browsedAt) }}</span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>

      <div class="grid gap-4 desk:grid-cols-2 desk:items-start">
        <div class="flex flex-col gap-4">
          <!-- 账号安全 -->
          <section class="ac-panel">
            <div class="ac-line border-b px-5 py-4">
              <h2 class="text-base font-bold">{{ $t('profile.accountSecurity') }}</h2>
              <p class="ac-muted text-xs">{{ $t('profile.accountSecuritySub') }}</p>
            </div>
            <div class="divide-y divide-[color:var(--ac-step-line)]">
              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[10rem] flex-1">
                  <div class="text-sm font-semibold">{{ $t('profile.loginPassword') }}</div>
                  <div class="ac-muted text-xs">{{ $t('profile.loginPasswordTip') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span class="ac-muted text-sm tracking-widest">••••••</span>
                  <button type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="showChangePwdModal = true">{{ $t('profile.modify') }}</button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[10rem] flex-1">
                  <div class="text-sm font-semibold">{{ $t('profile.payPassword') }}</div>
                  <div class="ac-muted text-xs">{{ hasPaymentPassword ? $t('profile.payPasswordSetDesc') : $t('profile.payPasswordUnsetDesc') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span v-if="hasPaymentPassword" class="ac-muted text-sm tracking-widest">••••••</span>
                  <button v-if="hasPaymentPassword" type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="showChangePayPwdModal = true">
                    {{ $t('profile.modify') }}
                  </button>
                  <button v-else type="button" class="ac-btn ac-btn--primary ac-btn--sm" @click="showSetPayPwdModal = true">
                    {{ $t('profile.set') }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[10rem] flex-1">
                  <div class="text-sm font-semibold">{{ $t('profile.phoneBinding') }}</div>
                  <div class="ac-muted text-xs">{{ userPhone ? $t('profile.bound') : $t('profile.unbound') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span v-if="userPhone" class="ac-muted text-sm tabular-nums">{{ maskedPhone }}</span>
                  <button type="button" class="ac-btn ac-btn--sm" :class="userPhone ? 'ac-btn--line' : 'ac-btn--primary'" @click="showBindPhoneModal = true">
                    {{ userPhone ? $t('profile.replace') : $t('profile.bind') }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[10rem] flex-1">
                  <div class="text-sm font-semibold">{{ $t('profile.emailBinding') }}</div>
                  <div class="ac-muted text-xs">{{ userEmail ? $t('profile.bound') : $t('profile.unbound') }}</div>
                </div>
                <div class="ml-auto flex items-center gap-3">
                  <span v-if="userEmail" class="ac-muted truncate text-sm">{{ maskedEmail }}</span>
                  <button type="button" class="ac-btn ac-btn--sm" :class="userEmail ? 'ac-btn--line' : 'ac-btn--primary'" @click="showBindEmailModal = true">
                    {{ userEmail ? $t('profile.replace') : $t('profile.bind') }}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- 收货管理 -->
          <section class="ac-panel">
            <div class="ac-line flex items-center justify-between gap-3 border-b px-5 py-4">
              <div class="min-w-0">
                <h2 class="text-base font-bold">{{ $t('profile.receivingManagement') }}</h2>
                <p class="ac-muted truncate text-xs">{{ $t('profile.receivingManagementSub') }}</p>
              </div>
              <button type="button" class="ac-btn ac-btn--line ac-btn--sm shrink-0" @click="openAddReceiving">
                <UIcon name="i-lucide-plus" style="width: 16px; height: 16px" />
                {{ $t('profile.addReceiving') }}
              </button>
            </div>

            <div v-if="receivingAccountsLoading" class="flex flex-col gap-3 p-5">
              <div v-for="n in 2" :key="n" class="h-10 animate-pulse rounded-lg" style="background: #f1edf5" />
            </div>

            <div v-else-if="receivingAccountsList.length" class="divide-y divide-[color:var(--ac-step-line)]">
              <div
                v-for="acc in receivingAccountsList"
                :key="acc.id || acc.content"
                class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5"
              >
                <div class="min-w-[10rem] flex-1">
                  <div class="flex items-center gap-2">
                    <span class="truncate text-sm font-semibold">
                      {{ acc.label || (acc.accountType === 'email' ? $t('profile.receivingEmailLabel') : $t('profile.receivingPhoneLabel')) }}
                    </span>
                    <span v-if="acc.isDefault" class="rounded-full px-2 py-0.5 text-[11px] font-semibold" style="background: #f1edff; color: #6242fc">{{ $t('profile.defaultBadge') }}</span>
                  </div>
                  <div class="ac-muted text-xs">
                    {{ acc.accountType === 'email' ? $t('profile.accountTypeEmail') : $t('profile.accountTypePhone') }}
                  </div>
                </div>
                <div class="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                  <span class="text-sm tabular-nums">{{ acc.content }}</span>
                  <div class="flex items-center gap-1">
                    <button v-if="!acc.isDefault && acc.id" type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="handleSetDefaultReceivingAccount(acc.id)">
                      {{ $t('profile.setDefault') }}
                    </button>
                    <button v-if="!acc.readOnly && acc.id" type="button" class="ac-btn ac-btn--line ac-btn--sm" @click="openEditReceiving(acc)">
                      {{ $t('common.edit') }}
                    </button>
                    <button v-if="!acc.readOnly && acc.id" type="button" class="ac-btn ac-btn--danger ac-btn--sm" @click="handleDeleteReceivingAccount(acc.id)">
                      {{ $t('profile.delete') }}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="flex flex-col items-center justify-center px-4 py-10 text-center">
              <UIcon name="i-lucide-inbox" class="mb-2" style="width: 28px; height: 28px; color: #b8a6c4" />
              <div class="ac-muted text-sm">{{ $t('profile.noReceiving') }}</div>
            </div>
          </section>
        </div>

        <div class="flex flex-col gap-4">
          <!-- 系统设置 -->
          <section class="ac-panel">
            <div class="ac-line flex items-center justify-between gap-3 border-b px-5 py-4">
              <h2 class="text-base font-bold">{{ $t('profile.systemSettings') }}</h2>
              <button type="button" class="ac-btn ac-btn--primary ac-btn--sm shrink-0" @click="submitSaveSettings">{{ $t('profile.saveSettings') }}</button>
            </div>
            <div class="divide-y divide-[color:var(--ac-step-line)]">
              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
                <div class="min-w-[10rem] flex-1">
                  <div class="text-sm font-semibold">{{ $t('profile.languageSetting') }}</div>
                  <div class="ac-muted text-xs">{{ currentSelectedLangName }}</div>
                </div>
                <div class="relative ml-auto">
                  <select v-model="settingsForm.language" class="ac-input appearance-none pr-9" style="height: 40px; width: auto; min-width: 11rem">
                    <option v-for="loc in availableLanguages" :key="loc.code" :value="loc.code">
                      {{ loc.name }} ({{ loc.code }})
                    </option>
                  </select>
                  <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" style="width: 16px; height: 16px; color: var(--ac-step-muted)" />
                </div>
              </div>

              <div v-for="tg in toggleSettings" :key="tg.key" class="flex items-center justify-between gap-4 px-5 py-3.5">
                <div class="min-w-0 flex-1 text-sm font-semibold">{{ tg.label }}</div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="settingsForm[tg.key]"
                  class="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150"
                  :style="{ background: settingsForm[tg.key] ? '#6242fc' : '#d9cfe0' }"
                  @click="settingsForm[tg.key] = !settingsForm[tg.key]"
                >
                  <span
                    class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150"
                    :class="settingsForm[tg.key] ? 'translate-x-5' : 'translate-x-0'"
                  />
                </button>
              </div>
            </div>
          </section>

          <!-- 退出登录 -->
          <section class="ac-panel">
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4">
              <div class="min-w-[10rem] flex-1">
                <div class="text-sm font-semibold">{{ $t('profile.logout') }}</div>
                <div class="ac-muted text-xs">{{ $t('profile.logoutConfirmSub') }}</div>
              </div>
              <button type="button" class="ac-btn ac-btn--danger ac-btn--sm ml-auto" @click="showLogoutConfirm = true">
                <UIcon name="i-lucide-log-out" style="width: 16px; height: 16px" />
                {{ $t('profile.logout') }}
              </button>
            </div>
          </section>
        </div>
      </div>
    </template>

    <!-- ==================== MODALS ==================== -->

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
                  <td class="py-2.5 font-bold tabular-nums" :class="tx.type === 'recharge' ? 'text-green' : 'text-fg'">{{ tx.amount }}</td>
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
        <button class="ac-btn ac-btn--ghost flex-1" @click="showAddReceivingModal = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" @click="submitAddReceivingAccount">{{ $t('profile.submitSave') }}</button>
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
        <button class="ac-btn ac-btn--ghost flex-1" @click="showChangePwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" @click="submitChangePassword">{{ $t('profile.submitChange') }}</button>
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
        <button class="ac-btn ac-btn--ghost flex-1" @click="showSetPayPwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" :disabled="setPayPwdLoading" @click="submitSetPayPassword">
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
        <button class="ac-btn ac-btn--ghost flex-1" @click="showChangePayPwdModal = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" :disabled="changePayPwdLoading" @click="submitChangePayPassword">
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
              <button class="ac-btn ac-btn--ghost shrink-0 tabular-nums" style="height: 48px" :disabled="phoneCodeCooldown > 0" @click="sendPhoneSmsCode">
                {{ phoneCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: phoneCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="ac-btn ac-btn--ghost flex-1" @click="showBindPhoneModal = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" @click="submitBindPhone">{{ $t('profile.confirmBind') }}</button>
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
              <button class="ac-btn ac-btn--ghost shrink-0 tabular-nums" style="height: 48px" :disabled="emailCodeCooldown > 0" @click="sendEmailVerifyCode">
                {{ emailCodeCooldown > 0 ? $t('profile.resendCode', { cooldown: emailCodeCooldown }) : $t('profile.getCode') }}
              </button>
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <button class="ac-btn ac-btn--ghost flex-1" @click="showBindEmailModal = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" @click="submitBindEmail">{{ $t('profile.confirmBind') }}</button>
      </template>
    </UModal>

    <!-- Logout confirm -->
    <UModal v-model:open="showLogoutConfirm" :title="$t('profile.logoutConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <p class="text-sm font-bold text-fg">{{ $t('profile.logoutConfirmMessage') }}</p>
        <p class="mt-1 text-xs leading-5 text-n56">{{ $t('profile.logoutConfirmSub') }}</p>
      </template>
      <template #footer>
        <button class="ac-btn ac-btn--ghost flex-1" @click="showLogoutConfirm = false">{{ $t('profile.cancel') }}</button>
        <button class="ac-btn ac-btn--primary flex-1" @click="handleLogout">{{ $t('profile.confirmLogout') }}</button>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { ProfilePageVM } from '~/composables/useProfilePage'
import ArcadePageHead from '../components/ArcadePageHead.vue'
import ArcadeThumb from '../components/ArcadeThumb.vue'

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
</script>
