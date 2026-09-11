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
      <div class="text-sm font-bold text-white">{{ error }}</div>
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
              <span class="h-card truncate text-white">{{ displayName }}</span>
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
            <span class="text-lg font-extrabold tabular-nums tracking-tight text-white transition-colors duration-150 group-hover:text-accent">{{ s.value }}</span>
            <span class="w-full truncate text-center text-[11px] font-semibold text-n56 min-[390px]:text-xs desk:text-right">{{ s.label }}</span>
          </NuxtLink>
        </div>
      </section>

      <!-- ── Quick links ──────────────────────────────────────────────────── -->
      <div class="grid grid-cols-2 gap-3 tab:grid-cols-4">
        <NuxtLink
          v-for="q in quickLinks"
          :key="q.to"
          :to="q.to"
          class="card card--hover flex items-center gap-3 p-4 no-underline"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-white">
            <UIcon :name="q.icon" class="size-5" />
          </span>
          <div class="min-w-0">
            <div class="truncate text-sm font-bold tracking-tight text-white">{{ q.label }}</div>
            <div v-if="q.sub" class="truncate text-xs font-semibold text-n56">{{ q.sub }}</div>
          </div>
        </NuxtLink>
      </div>

      <!-- ── Account security ─────────────────────────────────────────────── -->
      <section class="card">
        <div class="flex items-center justify-between border-b border-n8 px-5 py-4">
          <div>
            <h2 class="h-card text-white">{{ $t('profile.accountSecurity') }}</h2>
            <p class="text-xs font-semibold text-n56">{{ $t('profile.accountSecuritySub') }}</p>
          </div>
        </div>
        <div class="divide-y divide-n8">
          <!-- Login password -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-white">{{ $t('profile.loginPassword') }}</div>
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
              <div class="text-sm font-bold text-white">{{ $t('profile.payPassword') }}</div>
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
              <div class="text-sm font-bold text-white">{{ $t('profile.phoneBinding') }}</div>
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
              <div class="text-sm font-bold text-white">{{ $t('profile.emailBinding') }}</div>
              <div class="text-xs text-n56">{{ userEmail ? $t('profile.bound') : $t('profile.unbound') }}</div>
            </div>
            <div class="ml-auto flex items-center gap-3">
              <span v-if="userEmail" class="text-sm font-semibold text-n72">{{ maskedEmail }}</span>
              <button class="btn btn--sm" :class="userEmail ? 'btn--ghost' : 'btn--tonal'" @click="showBindEmailModal = true">
                {{ userEmail ? $t('profile.replace') : $t('profile.bind') }}
              </button>
            </div>
          </div>

          <!-- Real-name verification -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-white">{{ $t('profile.realnameAuth') }}</div>
              <div class="text-xs text-n56">{{ $t('profile.realnameAuthDesc') }}</div>
            </div>
            <span class="badge badge--green ml-auto gap-1">
              <UIcon name="i-lucide-badge-check" class="size-3" />
              {{ $t('profile.verified') }}
            </span>
          </div>
        </div>
      </section>

      <!-- ── Receiving accounts ───────────────────────────────────────────── -->
      <section class="card">
        <div class="flex items-center justify-between gap-3 border-b border-n8 px-5 py-4">
          <div class="min-w-0">
            <h2 class="h-card text-white">{{ $t('profile.receivingManagement') }}</h2>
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
                <span class="truncate text-sm font-bold text-white">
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
          <h2 class="h-card text-white">{{ $t('profile.groupTrading') }}</h2>
        </div>
        <div class="divide-y divide-n8">
          <button
            v-for="item in serviceItems"
            :key="item.label"
            class="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-n4"
            @click="item.action()"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-white">
              <UIcon :name="item.icon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-white">{{ item.label }}</div>
              <div class="truncate text-xs text-n56">{{ item.sub }}</div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
          </button>
          <NuxtLink
            to="/customer-service"
            class="flex w-full items-center gap-4 px-5 py-3.5 no-underline transition-colors duration-150 hover:bg-n4"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n8 text-white">
              <UIcon name="i-lucide-circle-help" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-white">{{ $t('profile.helpCenter') }}</div>
              <div class="truncate text-xs text-n56">{{ $t('profile.helpCenterSub') }}</div>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-n32" />
          </NuxtLink>
        </div>
      </section>

      <!-- ── Settings ─────────────────────────────────────────────────────── -->
      <section class="card">
        <div class="flex items-center justify-between gap-3 border-b border-n8 px-5 py-4">
          <h2 class="h-card text-white">{{ $t('profile.systemSettings') }}</h2>
          <button class="btn btn--filled btn--sm shrink-0" @click="submitSaveSettings">{{ $t('profile.saveSettings') }}</button>
        </div>
        <div class="divide-y divide-n8">
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-white">{{ $t('profile.languageSetting') }}</div>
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
            <div class="min-w-0 flex-1 text-sm font-bold text-white">{{ tg.label }}</div>
            <button
              type="button"
              role="switch"
              :aria-checked="settingsForm[tg.key]"
              class="relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150"
              :class="settingsForm[tg.key] ? 'bg-accent' : 'bg-n12'"
              @click="settingsForm[tg.key] = !settingsForm[tg.key]"
            >
              <span
                class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-150"
                :class="settingsForm[tg.key] ? 'translate-x-5' : 'translate-x-0'"
              />
            </button>
          </div>
        </div>
      </section>

      <!-- ── Danger zone ──────────────────────────────────────────────────── -->
      <section class="card">
        <div class="border-b border-n8 px-5 py-4">
          <h2 class="h-card text-white">{{ $t('profile.dangerZone') }}</h2>
        </div>
        <div class="divide-y divide-n8">
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-white">{{ $t('profile.logout') }}</div>
              <div class="text-xs text-n56">{{ $t('profile.logoutConfirmSub') }}</div>
            </div>
            <button class="btn btn--tonal btn--sm ml-auto gap-1" @click="showLogoutConfirm = true">
              <UIcon name="i-lucide-log-out" class="size-4" />
              {{ $t('profile.logout') }}
            </button>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div class="min-w-[11rem] flex-1">
              <div class="text-sm font-bold text-white">{{ $t('profile.deactivateAccount') }}</div>
              <div class="text-xs text-n56">{{ $t('profile.deactivateDesc') }}</div>
            </div>
            <button class="btn btn--danger btn--sm ml-auto" @click="showDeleteAccountModal = true">
              {{ $t('profile.deactivateBtn') }}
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
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-n12 text-white">
                <UIcon :name="item.icon" class="size-5" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="truncate text-sm font-bold text-white">{{ item.name }}</span>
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
                  <td class="py-2.5 font-semibold text-white">{{ h.name }}</td>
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
                  <td class="py-2.5 font-semibold text-white">{{ tx.title }}</td>
                  <td class="py-2.5 font-extrabold tabular-nums tracking-tight" :class="tx.type === 'recharge' ? 'text-green' : 'text-white'">{{ tx.amount }}</td>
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

    <!-- Favorites -->
    <UModal v-model:open="showFavoritesModal" :title="`${$t('profile.favoritesModalTitle')} (${favoritesList.length})`" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div v-if="favLoading" class="flex justify-center py-10">
          <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin text-n56" />
        </div>
        <div v-else-if="favoritesList.length > 0" class="flex max-h-80 flex-col gap-2 overflow-y-auto">
          <div v-for="fav in favoritesList" :key="fav.id" class="surface flex items-center gap-3 p-3">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-n12 text-white">
              <img v-if="fav.image" :src="fav.image" :alt="fav.name" class="h-full w-full object-cover" />
              <UIcon v-else :name="fav.icon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-bold text-white">{{ fav.name }}</div>
              <div class="text-sm font-extrabold tabular-nums tracking-tight text-white">{{ fav.price }}</div>
            </div>
            <button class="btn btn--tonal btn--sm shrink-0" @click="navigateTo(`/product-detail/${fav.id}`)">{{ $t('profile.goToBuy') }}</button>
          </div>
        </div>
        <div v-else class="flex flex-col items-center justify-center py-10 text-center">
          <UIcon name="i-lucide-heart" class="mb-2 size-7 text-n32" />
          <div class="text-sm font-semibold text-n56">{{ $t('profile.noFavorites') }}</div>
        </div>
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

    <!-- Delete account confirm -->
    <UModal v-model:open="showDeleteAccountModal" :title="$t('profile.deactivateConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <div class="flex flex-col gap-3">
          <div class="flex items-start gap-3 rounded-xl bg-red-16 p-3">
            <UIcon name="i-lucide-triangle-alert" class="mt-0.5 size-5 shrink-0 text-red-hover" />
            <p class="text-sm font-semibold leading-5 text-white">
              {{ $t('profile.deactivateWarning1') }}<span class="font-extrabold text-red-hover">{{ $t('profile.deactivateWarningHighlight') }}</span>。
            </p>
          </div>
          <p class="text-xs font-semibold leading-4 text-n56">{{ $t('profile.deactivateWarning2') }}</p>
        </div>
      </template>
      <template #footer>
        <button class="btn btn--tonal btn--md flex-1" @click="showDeleteAccountModal = false">{{ $t('profile.cancel') }}</button>
        <button class="btn btn--danger btn--md flex-1" @click="submitDeleteAccount">{{ $t('profile.confirmDeactivate') }}</button>
      </template>
    </UModal>

    <!-- Logout confirm -->
    <UModal v-model:open="showLogoutConfirm" :title="$t('profile.logoutConfirmTitle')" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <p class="text-sm font-bold text-white">{{ $t('profile.logoutConfirmMessage') }}</p>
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
import type { ProfileReply } from '~/generated/api/consumer_bff.pb'
import { normalizeLocale, useRegionLangStore } from '~/stores/regionLang'
import { formatDateTime } from '~/utils/money'

definePageMeta({ middleware: 'auth' })

const { t, locale, locales, setLocale } = useI18n()
const globalApi = useGlobalApi()
const regionLangStore = useRegionLangStore()

const apiLanguages = ref<{ code: string; name: string }[]>([])

const availableLanguages = computed(() => {
  if (apiLanguages.value.length > 0) {
    return apiLanguages.value
  }
  if (Array.isArray(locales.value)) {
    return locales.value.map((l: any) => {
      if (typeof l === 'string') {
        return { code: normalizeLocale(l), name: l }
      }
      return { code: normalizeLocale(l.code), name: l.name || l.code }
    })
  }
  return [
    { code: 'zh-CN', name: '简体中文' },
    { code: 'en-US', name: 'English' },
  ]
})

const currentSelectedLangName = computed(() => {
  const found = availableLanguages.value.find(l => l.code === settingsForm.language)
  return found ? `${found.name} (${found.code})` : settingsForm.language
})
const authStore = useAuthStore()
const authApi = useAuthApi()
const balanceApi = useBalanceApi()
const couponApi = useCouponApi()
const orderApi = useOrderApi()
const productApi = useProductApi()
const router = useRouter()
const toast = useToast()

const profile = ref<ProfileReply | null>(null)
const balanceAmount = ref<string | number>('5545400')
const availableCouponsCount = ref(2)
const totalOrdersCount = ref(17)
const pendingOrdersCount = ref(2)
const processingOrdersCount = ref(3)
const completedOrdersCount = ref(12)

const loading = ref(true)
const error = ref('')

// Modals State
const showRedeemModal = ref(false)
const showDirectRechargeModal = ref(false)
const showTxHistoryModal = ref(false)
const showFavoritesModal = ref(false)
const showBalanceModal = ref(false)
const showLogoutConfirm = ref(false)

// Receiving Accounts Book state
const receivingAccountsLoading = ref(false)
const receivingAccountsList = ref<any[]>([])
const showAddReceivingModal = ref(false)
const editingReceivingId = ref('')
const addReceivingForm = reactive({
  label: '',
  accountType: 'email',
  content: '',
})

// Security Sub-Modals State
const showChangePwdModal = ref(false)
const showSetPayPwdModal = ref(false)
const showChangePayPwdModal = ref(false)
const showBindPhoneModal = ref(false)
const showBindEmailModal = ref(false)
const showDeleteAccountModal = ref(false)

const hasPaymentPassword = ref(false)
const setPayPwdLoading = ref(false)
const changePayPwdLoading = ref(false)

watch(showSetPayPwdModal, (val) => {
  if (!val) {
    setPayPwdForm.password = ''
    setPayPwdForm.confirmPassword = ''
  }
})

watch(showChangePayPwdModal, (val) => {
  if (!val) {
    changePayPwdForm.oldPassword = ''
    changePayPwdForm.newPassword = ''
  }
})

// Code Cooldowns
const phoneCodeCooldown = ref(0)
const emailCodeCooldown = ref(0)
let phoneTimer: any = null
let emailTimer: any = null

// User Computed
const userPhone = computed(() => authStore.user?.phone || (profile.value as any)?.phone || '')
const userEmail = computed(() => authStore.user?.email || (profile.value as any)?.email || '')
const displayName = computed(() => profile.value?.nickname || authStore.user?.nickname || t('profile.user'))
const avatarInitial = computed(() =>
  profile.value?.avatarInitial || profile.value?.nickname?.charAt(0) || authStore.user?.nickname?.charAt(0) || '?',
)

const maskedPhone = computed(() => {
  if (!userPhone.value) return t('profile.unbound')
  return userPhone.value.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
})

const maskedEmail = computed(() => {
  if (!userEmail.value) return t('profile.unbound')
  const [name, domain] = userEmail.value.split('@')
  if (!domain) return userEmail.value
  const maskedName = name.length > 2 ? name.slice(0, 2) + '***' : name + '***'
  return `${maskedName}@${domain}`
})

const stats = computed(() => [
  { value: availableCouponsCount.value, label: t('profile.statCoupons'), to: '/coupons' },
  { value: totalOrdersCount.value, label: t('profile.statOrders'), to: '/orders?tab=all' },
  { value: pendingOrdersCount.value, label: t('profile.statPending'), to: '/orders?tab=pending_payment' },
  { value: processingOrdersCount.value, label: t('profile.statProcessing'), to: '/orders?tab=paid' },
  { value: completedOrdersCount.value, label: t('profile.statCompleted'), to: '/orders?tab=completed' },
])

const quickLinks = computed(() => [
  { to: '/orders', icon: 'i-lucide-package', label: t('profile.myOrders'), sub: t('profile.allOrders') },
  { to: '/coupons', icon: 'i-lucide-ticket', label: t('profile.myCoupons'), sub: t('profile.couponsAvailable', { count: availableCouponsCount.value }) },
  { to: '/balance', icon: 'i-lucide-wallet', label: t('profile.myBalance'), sub: `${t('profile.approx')} ${displayBalance.value}` },
  { to: '/after-sale', icon: 'i-lucide-life-buoy', label: t('nav.afterSale'), sub: t('profile.helpCenterSub') },
])

const serviceItems = computed(() => [
  { icon: 'i-lucide-gift', label: t('profile.redeemManagement'), sub: t('profile.redeemManagementSub'), action: () => { showRedeemModal.value = true } },
  { icon: 'i-lucide-history', label: t('profile.txHistory'), sub: t('profile.txHistorySub'), action: openTxHistoryModal },
  { icon: 'i-lucide-heart', label: t('profile.myFavorites'), sub: t('profile.favoritesCount', { count: favoritesList.value.length }), action: openFavoritesModal },
])

const toggleSettings = computed(() => [
  { key: 'pushNotification' as const, label: t('profile.orderPushNotification') },
  { key: 'smsNotification' as const, label: t('profile.smsNotification') },
])

const txFilters = computed(() => [
  { key: 'all', label: t('profile.txStatementAll') },
  { key: 'recharge', label: t('profile.txStatementRecharge') },
  { key: 'expense', label: t('profile.txStatementExpense') },
])

// Security Forms
const changePwdForm = reactive({ oldPassword: '', newPassword: '' })
const setPayPwdForm = reactive({ password: '', confirmPassword: '' })
const changePayPwdForm = reactive({ oldPassword: '', newPassword: '' })
const bindPhoneForm = reactive({ phone: '', code: '' })
const bindEmailForm = reactive({ email: '', code: '' })

// Settings Form
const settingsForm = reactive({
  language: (locale.value as string) || 'zh-CN',
  pushNotification: true,
  smsNotification: true,
  darkMode: true,
})

// Forms & Tab State
const redeemCode = ref('')
const redeemTab = ref<'available' | 'history'>('available')
const activeRechargeItem = ref<any>(null)
const rechargeForm = reactive({
  accountType: 'qq',
  account: '',
  region: 'ios-qq',
})

const txFilter = ref('all')
const txLoading = ref(false)
const txList = ref<any[]>([])

const favLoading = ref(false)
const favoritesList = ref<any[]>([])

const securityForm = reactive({
  oldPassword: '',
  newPassword: '',
})

// Mock lists fallback
const redeemAvailableList = [
  { id: '1', name: '王者荣耀点券直充', icon: 'i-lucide-gamepad-2', type: 'direct', desc: '企业福利 · 价值 ¥68 · 直接充入游戏账号' },
  { id: '2', name: '视频VIP月卡', icon: 'i-lucide-clapperboard', type: 'card', desc: '企业福利 · 价值 ¥30 · 卡密使用' },
  { id: '3', name: '音乐会员季卡', icon: 'i-lucide-music', type: 'card', desc: '企业福利 · 价值 ¥45 · 卡密使用' },
  { id: '4', name: '外卖会员月卡', icon: 'i-lucide-utensils', type: 'direct', desc: '企业福利 · 价值 ¥25 · 手机号直充' },
  { id: '5', name: 'Steam充值卡 ¥50', icon: 'i-lucide-gamepad-2', type: 'card', desc: '企业福利 · 价值 ¥50 · 卡密使用' },
]

const redeemHistoryList = [
  { time: '2026-07-10 14:30', name: '视频VIP月卡', type: 'card', status: 'used' },
  { time: '2026-07-08 10:20', name: '王者荣耀点券', type: 'direct', status: 'used' },
  { time: '2026-07-05 09:15', name: '音乐会员月卡', type: 'card', status: 'used' },
  { time: '2026-06-28 16:45', name: '外卖会员月卡', type: 'direct', status: 'expired' },
]



const displayBalance = computed(() => {
  const num = Number(balanceAmount.value) / 100
  return `$${num.toFixed(2)} USD`
})

function onBalanceUpdated(newBalanceCents: string) {
  balanceAmount.value = newBalanceCents
  fetchData()
}

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const p = await authApi.getProfile()
    profile.value = p
    if ((p as any).hasPaymentPassword !== undefined) {
      hasPaymentPassword.value = Boolean((p as any).hasPaymentPassword)
    } else if ((p as any).hasPayPassword !== undefined) {
      hasPaymentPassword.value = Boolean((p as any).hasPayPassword)
    } else if ((p as any).isSetPaymentPassword !== undefined) {
      hasPaymentPassword.value = Boolean((p as any).isSetPaymentPassword)
    }
    if (p.couponCount !== undefined) availableCouponsCount.value = Number(p.couponCount) || 0
    if (p.orderCount !== undefined) totalOrdersCount.value = Number(p.orderCount) || 0
    if (p.settings) {
      if (p.settings.language) settingsForm.language = normalizeLocale(p.settings.language)
      if (p.settings.pushNotification !== undefined) settingsForm.pushNotification = p.settings.pushNotification
      if (p.settings.smsNotification !== undefined) settingsForm.smsNotification = p.settings.smsNotification
      if (p.settings.darkMode !== undefined) settingsForm.darkMode = p.settings.darkMode
    }
  } catch (err: any) {
    // Graceful fallback
  }

  // Global Languages API
  try {
    const langRes = await globalApi.listLanguages().catch(() => null)
    if (langRes && langRes.items && langRes.items.length > 0) {
      apiLanguages.value = langRes.items.map(l => ({
        code: normalizeLocale(l.code),
        name: l.nativeName || l.name || l.code,
      }))
    }
  } catch {}

  // Balance API
  try {
    const bal = await balanceApi.getBalance()
    if (bal && (bal as any).balanceAmount !== undefined) {
      balanceAmount.value = (bal as any).balanceAmount
    }
  } catch {
    // Keep mock fallback
  }

  // Coupon API
  try {
    const c = await couponApi.listCoupons('available')
    if (c.items) availableCouponsCount.value = c.items.length
  } catch {}

  // Orders Count
  try {
    const ords = await orderApi.listOrders({ page: 1, pageSize: 50 })
    if (ords.items) {
      totalOrdersCount.value = Number(ords.total) || ords.items.length
      pendingOrdersCount.value = ords.items.filter((o: any) => o.status === 'pending_payment' || o.status === 'wait_pay').length
      processingOrdersCount.value = ords.items.filter((o: any) => o.status === 'paid' || o.status === 'delivered' || o.status === 'shipped').length
      completedOrdersCount.value = ords.items.filter((o: any) => o.status === 'completed').length
    }
  } catch {}

  loading.value = false
}

async function openTxHistoryModal() {
  showTxHistoryModal.value = true
  fetchTxList()
}

async function switchTxFilter(filter: string) {
  txFilter.value = filter
  fetchTxList()
}

async function fetchTxList() {
  txLoading.value = true
  try {
    const res = await balanceApi.listWalletTransactions({ tab: txFilter.value as any })
    if (res.items) {
      txList.value = res.items.map((tx: any) => ({
        time: formatDateTime(tx.createdAt),
        title: tx.summary || tx.bizType || t('profile.defaultTxTitle'),
        amount: `${tx.direction === 'in' ? '+' : '-'}$${(Number(tx.amount || 0) / 100).toFixed(2)}`,
        type: tx.direction === 'in' ? 'recharge' : 'expense'
      }))
    } else {
      txList.value = []
    }
  } catch {
    txList.value = []
  } finally {
    txLoading.value = false
  }
}

async function openFavoritesModal() {
  showFavoritesModal.value = true
  favLoading.value = true
  try {
    const res = await productApi.listFavorites({ page: 1, pageSize: 20 })
    if (res.items) {
      favoritesList.value = res.items.map((f: any) => ({
        id: f.productId,
        name: f.title || f.name || t('profile.defaultFavName'),
        price: `$${(Number(f.minPrice || 0) / 100).toFixed(2)}`,
        image: f.coverImage,
        icon: 'i-lucide-package'
      }))
    } else {
      favoritesList.value = []
    }
  } catch {
    favoritesList.value = []
  } finally {
    favLoading.value = false
  }
}

function submitRedeemCode() {
  if (!redeemCode.value) return
  toast.add({ title: t('profile.toastRedeemSuccess'), description: t('profile.toastRedeemSuccessDesc', { code: redeemCode.value }), color: 'success', icon: 'i-lucide-circle-check' })
  redeemCode.value = ''
}

function openDirectRecharge(item: any) {
  if (item.type === 'card') {
    const code = `XXXX-XXXX-XXXX-${Math.floor(1000 + Math.random() * 9000)}`
    toast.add({ title: t('profile.toastCardSent'), description: t('profile.toastCardSentDesc', { code }), color: 'success', icon: 'i-lucide-key-round' })
    return
  }
  activeRechargeItem.value = item
  showDirectRechargeModal.value = true
}

function submitDirectRecharge() {
  if (!rechargeForm.account) {
    toast.add({ title: t('profile.toastEnterAccount'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  toast.add({ title: t('profile.toastRechargeSubmitted'), description: t('profile.toastRechargeSubmittedDesc', { account: rechargeForm.account }), color: 'success', icon: 'i-lucide-circle-check' })
  showDirectRechargeModal.value = false
}

async function submitChangePassword() {
  if (!changePwdForm.oldPassword || !changePwdForm.newPassword) {
    toast.add({ title: t('profile.toastFillPasswords'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  try {
    await authApi.changePassword({ oldPassword: changePwdForm.oldPassword, newPassword: changePwdForm.newPassword })
    toast.add({ title: t('profile.toastPasswordChanged'), description: t('profile.toastPasswordChangedDesc'), color: 'success', icon: 'i-lucide-circle-check' })
    showChangePwdModal.value = false
    changePwdForm.oldPassword = ''
    changePwdForm.newPassword = ''
  } catch (err: any) {
    toast.add({ title: t('profile.toastPasswordChangeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function submitSetPayPassword() {
  if (!setPayPwdForm.password || setPayPwdForm.password.length !== 6 || !/^\d{6}$/.test(setPayPwdForm.password)) {
    toast.add({ title: t('profile.toastEnter6DigitPin'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  if (setPayPwdForm.password !== setPayPwdForm.confirmPassword) {
    toast.add({ title: t('profile.toastPinMismatch'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  setPayPwdLoading.value = true
  try {
    await authApi.setPaymentPassword({ password: setPayPwdForm.password })
    toast.add({ title: t('profile.toastPinSet'), color: 'success', icon: 'i-lucide-circle-check' })
    hasPaymentPassword.value = true
    showSetPayPwdModal.value = false
    setPayPwdForm.password = ''
    setPayPwdForm.confirmPassword = ''
  } catch (err: any) {
    toast.add({ title: t('profile.toastPinSetFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    setPayPwdLoading.value = false
  }
}

async function submitChangePayPassword() {
  if (!changePayPwdForm.oldPassword || changePayPwdForm.oldPassword.length !== 6 || !/^\d{6}$/.test(changePayPwdForm.oldPassword)) {
    toast.add({ title: t('profile.toastEnterOldPin'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  if (!changePayPwdForm.newPassword || changePayPwdForm.newPassword.length !== 6 || !/^\d{6}$/.test(changePayPwdForm.newPassword)) {
    toast.add({ title: t('profile.toastEnterNewPin'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  changePayPwdLoading.value = true
  try {
    await authApi.changePaymentPassword({ oldPassword: changePayPwdForm.oldPassword, newPassword: changePayPwdForm.newPassword })
    toast.add({ title: t('profile.toastPinChanged'), color: 'success', icon: 'i-lucide-circle-check' })
    showChangePayPwdModal.value = false
    changePayPwdForm.oldPassword = ''
    changePayPwdForm.newPassword = ''
  } catch (err: any) {
    toast.add({ title: t('profile.toastPinChangeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  } finally {
    changePayPwdLoading.value = false
  }
}

async function sendPhoneSmsCode() {
  if (!bindPhoneForm.phone) {
    toast.add({ title: t('profile.toastEnterPhone'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  try {
    await authApi.sendSmsCode({ phone: bindPhoneForm.phone, scene: 'payment' })
    toast.add({ title: t('profile.toastCodeSentPhone'), color: 'info', icon: 'i-lucide-send' })
    phoneCodeCooldown.value = 60
    phoneTimer = setInterval(() => {
      phoneCodeCooldown.value--
      if (phoneCodeCooldown.value <= 0) clearInterval(phoneTimer)
    }, 1000)
  } catch (err: any) {
    toast.add({ title: t('profile.toastSendCodeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function submitBindPhone() {
  if (!bindPhoneForm.phone || !bindPhoneForm.code) {
    toast.add({ title: t('profile.toastFillPhoneAndCode'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  try {
    await authApi.bindPhone({ phone: bindPhoneForm.phone, code: bindPhoneForm.code })
    toast.add({ title: t('profile.toastPhoneBound'), color: 'success', icon: 'i-lucide-circle-check' })
    showBindPhoneModal.value = false
    bindPhoneForm.phone = ''
    bindPhoneForm.code = ''
    fetchData()
  } catch (err: any) {
    toast.add({ title: t('profile.toastPhoneBindFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function sendEmailVerifyCode() {
  if (!bindEmailForm.email) {
    toast.add({ title: t('profile.toastEnterEmail'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  try {
    await authApi.sendEmailCode({ email: bindEmailForm.email, scene: 'bind_email' })
    toast.add({ title: t('profile.toastCodeSentEmail'), color: 'info', icon: 'i-lucide-send' })
    emailCodeCooldown.value = 60
    emailTimer = setInterval(() => {
      emailCodeCooldown.value--
      if (emailCodeCooldown.value <= 0) clearInterval(emailTimer)
    }, 1000)
  } catch (err: any) {
    toast.add({ title: t('profile.toastSendCodeFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function submitBindEmail() {
  if (!bindEmailForm.email || !bindEmailForm.code) {
    toast.add({ title: t('profile.toastFillEmailAndCode'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  try {
    await authApi.bindEmail({ email: bindEmailForm.email, code: bindEmailForm.code })
    toast.add({ title: t('profile.toastEmailBound'), color: 'success', icon: 'i-lucide-circle-check' })
    showBindEmailModal.value = false
    bindEmailForm.email = ''
    bindEmailForm.code = ''
    fetchData()
  } catch (err: any) {
    toast.add({ title: t('profile.toastEmailBindFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function submitDeleteAccount() {
  try {
    await authApi.deleteAccount()
    toast.add({ title: t('profile.toastDeactivated'), description: t('profile.toastDeactivatedDesc'), color: 'success', icon: 'i-lucide-circle-check' })
    authStore.logout()
    router.push('/')
  } catch (err: any) {
    toast.add({ title: t('profile.toastDeactivateFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
    showDeleteAccountModal.value = false
  }
}

async function submitSaveSettings() {
  try {
    const normLang = normalizeLocale(settingsForm.language)
    await authApi.updateSettings({
      language: normLang,
      pushNotification: settingsForm.pushNotification,
      smsNotification: settingsForm.smsNotification,
      darkMode: settingsForm.darkMode,
    })
    regionLangStore.setRegionAndLang({ lang: normLang })
    if (normLang && normLang !== locale.value) {
      await setLocale(normLang as any)
    }
    toast.add({ title: t('profile.toastSettingsSaved'), color: 'success', icon: 'i-lucide-circle-check' })
  } catch (err: any) {
    toast.add({ title: t('profile.toastSaveFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

function getFallbackReceivingAccounts() {
  const userEmail = (authStore.user as any)?.email || (profile.value as any)?.email || 'user@example.com'
  const userPhone = (authStore.user as any)?.phone || (profile.value as any)?.phone
  const items: any[] = []
  if (userEmail) {
    items.push({
      id: '',
      label: t('profile.defaultEmailLabel'),
      accountType: 'email',
      content: userEmail,
      isDefault: true,
      readOnly: true,
    })
  }
  if (userPhone) {
    items.push({
      id: '',
      label: t('profile.defaultPhoneLabel'),
      accountType: 'phone',
      content: userPhone,
      isDefault: false,
      readOnly: true,
    })
  }
  return items
}

async function fetchReceivingAccounts() {
  receivingAccountsLoading.value = true
  try {
    const res = await authApi.listReceivingAccounts()
    if (res && res.items && res.items.length > 0) {
      receivingAccountsList.value = res.items
    } else {
      receivingAccountsList.value = getFallbackReceivingAccounts()
    }
  } catch {
    receivingAccountsList.value = getFallbackReceivingAccounts()
  } finally {
    receivingAccountsLoading.value = false
  }
}

async function handleSetDefaultReceivingAccount(id: string) {
  if (!id) return
  try {
    await authApi.setDefaultReceivingAccount(id)
    toast.add({ title: t('profile.toastDefaultAccountSet'), color: 'success', icon: 'i-lucide-circle-check' })
    fetchReceivingAccounts()
  } catch (err: any) {
    toast.add({ title: t('profile.toastSetDefaultFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

async function handleDeleteReceivingAccount(id: string) {
  if (!id) return
  if (!confirm(t('profile.confirmDeleteAccount'))) return
  try {
    await authApi.deleteReceivingAccount(id)
    toast.add({ title: t('profile.toastAccountDeleted'), color: 'neutral', icon: 'i-lucide-trash-2' })
    fetchReceivingAccounts()
  } catch (err: any) {
    toast.add({ title: t('profile.toastDeleteFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

function openAddReceiving() {
  editingReceivingId.value = ''
  addReceivingForm.label = ''
  addReceivingForm.accountType = 'email'
  addReceivingForm.content = ''
  showAddReceivingModal.value = true
}

function openEditReceiving(acc: any) {
  editingReceivingId.value = acc.id
  addReceivingForm.label = acc.label || ''
  addReceivingForm.accountType = acc.accountType || 'email'
  addReceivingForm.content = acc.content || ''
  showAddReceivingModal.value = true
}

async function submitAddReceivingAccount() {
  if (!addReceivingForm.content) {
    toast.add({ title: t('profile.toastFillAccountContent'), color: 'warning', icon: 'i-lucide-triangle-alert' })
    return
  }
  const label = addReceivingForm.label || (addReceivingForm.accountType === 'email' ? t('profile.receivingEmailLabel') : t('profile.receivingPhoneLabel'))
  try {
    if (editingReceivingId.value) {
      await authApi.updateReceivingAccount(editingReceivingId.value, { label, content: addReceivingForm.content })
      toast.add({ title: t('common.operationSuccess'), color: 'success', icon: 'i-lucide-circle-check' })
    } else {
      await authApi.createReceivingAccount({
        label,
        accountType: addReceivingForm.accountType,
        content: addReceivingForm.content,
      })
      toast.add({ title: t('profile.toastAccountAdded'), color: 'success', icon: 'i-lucide-circle-check' })
    }
    showAddReceivingModal.value = false
    editingReceivingId.value = ''
    addReceivingForm.label = ''
    addReceivingForm.content = ''
    fetchReceivingAccounts()
  } catch (err: any) {
    toast.add({ title: t('profile.toastAddFailed'), description: err.message || t('common.networkError'), color: 'error', icon: 'i-lucide-circle-x' })
  }
}

function handleLogout() {
  authStore.logout()
  router.push('/')
}

onMounted(() => {
  fetchData()
  fetchReceivingAccounts()
  if (authStore.token && !authStore.user) {
    authApi.getMe().then(me => authStore.setUser(me)).catch(() => {})
  }
})
</script>
