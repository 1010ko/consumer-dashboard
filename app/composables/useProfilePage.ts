import type { ProfileReply } from '~/generated/api/consumer_bff.pb'
import type { StorefrontHistoryItem as BrowseHistoryItem } from '~/composables/useBrowseHistoryApi'
import { normalizeLocale, useRegionLangStore } from '~/stores/regionLang'
import { formatDateTime, formatMoney } from '~/utils/money'

/**
 * 个人中心：资料、统计、收货账号簿、安全设置（登录/支付密码、绑定手机/邮箱）、偏好设置、流水与兑换弹窗。
 * 纯展示状态（兑换弹窗内的 tab、退出确认框）归模板视图。
 */
export function useProfilePage() {
  const { t, locale, locales, setLocale } = useI18n()
  const globalApi = useGlobalApi()
  const regionLangStore = useRegionLangStore()

  const availableLanguages = computed(() => {
    if (regionLangStore.availableLanguages.length > 0) {
      return regionLangStore.availableLanguages
    }
    return [
      { code: 'zh-CN', name: '简体中文' },
      { code: 'zh-TW', name: '繁體中文' },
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
  const productApi = useProductApi()
  const browseHistoryApi = useBrowseHistoryApi()
  const { get } = useApi()
  const router = useRouter()
  const toast = useToast()
  const storeContext = useStoreContext()

  const profile = ref<ProfileReply | null>(null)
  const availableCouponsCount = ref(2)

  const loading = ref(true)
  const error = ref('')

  // Modals State
  const showRedeemModal = ref(false)
  const showDirectRechargeModal = ref(false)
  const showTxHistoryModal = ref(false)
  const showBalanceModal = ref(false)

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
    { value: availableCouponsCount.value, label: t('profile.statCoupons'), to: storeContext.path('/coupons') },
    { value: '—', label: t('profile.statOrders'), to: storeContext.path('/orders?tab=all') },
    { value: '—', label: t('profile.statPending'), to: storeContext.path('/orders?tab=pending_payment') },
    { value: '—', label: t('profile.statProcessing'), to: storeContext.path('/orders?tab=paid') },
    { value: '—', label: t('profile.statCompleted'), to: storeContext.path('/orders?tab=completed') },
  ])

  const serviceItems = computed(() => [
    { icon: 'i-lucide-gift', label: t('profile.redeemManagement'), sub: t('profile.redeemManagementSub'), action: () => { showRedeemModal.value = true } },
    { icon: 'i-lucide-history', label: t('profile.txHistory'), sub: t('profile.txHistorySub'), action: openTxHistoryModal },
    { icon: 'i-lucide-heart', label: t('profile.myFavorites'), sub: t('profile.favoritesCount', { count: favoritesCount.value }), action: () => navigateTo(storeContext.path('/favorites')) },
    { icon: 'i-lucide-footprints', label: t('profile.myBrowseHistory'), sub: t('profile.browseHistoryCount', { count: browseHistoryCount.value }), action: () => navigateTo(storeContext.path('/history')) },
    { icon: 'i-lucide-coins', label: t('profile.myPoints'), sub: t('profile.pointsBalance', { count: pointsBalance.value }), action: () => navigateTo(storeContext.path('/points')) },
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
  const activeRechargeItem = ref<any>(null)
  const rechargeForm = reactive({
    accountType: 'qq',
    account: '',
    region: 'ios-qq',
  })

  const txFilter = ref('all')
  const txLoading = ref(false)
  const txList = ref<any[]>([])

  const favoritesCount = ref(0)
  const browseHistoryCount = ref(0)
  const pointsBalance = ref(0)
  const recentHistoryItems = ref<BrowseHistoryItem[]>([])

  function formatHistoryPrice(amount?: string | number, currency = 'USD') {
    return formatMoney(amount, currency)
  }

  function formatRelativeTime(timestamp?: string | number) {
    if (!timestamp) return ''
    const num = Number(timestamp)
    const time = (!Number.isNaN(num) && num > 100000000000) ? num : new Date(timestamp).getTime()
    if (Number.isNaN(time)) return ''
    const diffSec = Math.floor((Date.now() - time) / 1000)
    if (diffSec < 60) return t('history.justNow')
    if (diffSec < 3600) return t('history.minutesAgo', { n: Math.max(1, Math.floor(diffSec / 60)) })
    if (diffSec < 86400) return t('history.hoursAgo', { n: Math.floor(diffSec / 3600) })
    return t('history.daysAgo', { n: Math.floor(diffSec / 86400) })
  }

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



  async function fetchData() {
    loading.value = true
    error.value = ''
    try {
      const p = await authApi.getProfile()
      profile.value = p
      if (p.paymentPasswordSet !== undefined) {
        hasPaymentPassword.value = Boolean(p.paymentPasswordSet)
      } else if ((p as any).hasPaymentPassword !== undefined) {
        hasPaymentPassword.value = Boolean((p as any).hasPaymentPassword)
      } else if ((p as any).hasPayPassword !== undefined) {
        hasPaymentPassword.value = Boolean((p as any).hasPayPassword)
      } else if ((p as any).isSetPaymentPassword !== undefined) {
        hasPaymentPassword.value = Boolean((p as any).isSetPaymentPassword)
      }
      if (p.couponCount !== undefined) availableCouponsCount.value = Number(p.couponCount) || 0
      try {
        const favRes = await productApi.listFavorites({ page: 1, pageSize: 1 }).catch(() => null)
        if (favRes) {
          favoritesCount.value = Number(favRes.total || favRes.items?.length || 0)
        }
      } catch {}
      try {
        const historyRes = await browseHistoryApi.listBrowseHistory({ page: 1, pageSize: 6 }).catch(() => null)
        if (historyRes) {
          browseHistoryCount.value = Number(historyRes.total || historyRes.items?.length || 0)
          recentHistoryItems.value = (historyRes.items || []).filter(item => !!item.product)
        }
      } catch {}
      try {
        const pointsRes = await get<{ balance?: string }>('/v1/consumer/points', { page: 1, pageSize: 1 }).catch(() => null)
        if (pointsRes) pointsBalance.value = Number(pointsRes.balance ?? 0)
      } catch {}
      if (p.settings) {
        if (p.settings.language) settingsForm.language = normalizeLocale(p.settings.language)
        if (p.settings.pushNotification !== undefined) settingsForm.pushNotification = p.settings.pushNotification
        if (p.settings.smsNotification !== undefined) settingsForm.smsNotification = p.settings.smsNotification
        if (p.settings.darkMode !== undefined) settingsForm.darkMode = p.settings.darkMode
      }
    } catch (err: any) {
      // Graceful fallback
    }

    // Coupon API
    try {
      const c = await couponApi.listCoupons('available')
      if (c.items) availableCouponsCount.value = c.items.length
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

  function isIncome(tx: any): boolean {
    const dir = String(tx.direction || '').toLowerCase().trim()
    if (dir === 'in' || dir === 'income' || dir === 'inflow' || dir === 'plus') return true
    if (dir === 'out' || dir === 'expense' || dir === 'outflow' || dir === 'minus') return false

    const biz = String(tx.bizType || '').toLowerCase().trim()
    if (biz === 'recharge' || biz === 'refund') return true
    if (biz === 'consume') return false

    if (tx.balanceAfter !== undefined && tx.balanceBefore !== undefined) {
      return Number(tx.balanceAfter) > Number(tx.balanceBefore)
    }
    return false
  }

  const txBizTypeKeys: Record<string, string> = {
    recharge: 'balance.typeRecharge',
    consume: 'balance.typeConsume',
    refund: 'balance.typeRefund',
  }

  function txBizTypeLabel(type: string) {
    const key = txBizTypeKeys[type]
    return key ? t(key) : type
  }

  async function fetchTxList() {
    txLoading.value = true
    try {
      const res = await balanceApi.listWalletTransactions({ tab: txFilter.value as any })
      if (res.items) {
        txList.value = res.items.map((tx: any) => {
          const income = isIncome(tx)
          return {
            time: formatDateTime(tx.createdAt),
            title: txBizTypeLabel(tx.bizType) || tx.summary || t('profile.defaultTxTitle'),
            amount: `${income ? '+' : '-'}$${(Number(tx.amount || 0) / 100).toFixed(2)}`,
            type: income ? 'recharge' : 'expense',
          }
        })
      } else {
        txList.value = []
      }
    } catch {
      txList.value = []
    } finally {
      txLoading.value = false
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
    router.push(storeContext.path('/'))
  }

  onMounted(() => {
    fetchData()
    fetchReceivingAccounts()
    if (authStore.token && !authStore.user) {
      authApi.getMe().then(me => authStore.setUser(me)).catch(() => {})
    }
  })

  return reactive({
    availableLanguages, currentSelectedLangName, profile, loading, error, showRedeemModal,
    showDirectRechargeModal, showTxHistoryModal, receivingAccountsLoading, receivingAccountsList,
    showAddReceivingModal, editingReceivingId, addReceivingForm, showChangePwdModal, showSetPayPwdModal,
    showChangePayPwdModal, showBindPhoneModal, showBindEmailModal, hasPaymentPassword, setPayPwdLoading,
    changePayPwdLoading, phoneCodeCooldown, emailCodeCooldown, userPhone, userEmail, displayName,
    avatarInitial, maskedPhone, maskedEmail, stats, serviceItems, toggleSettings, txFilters, changePwdForm,
    setPayPwdForm, changePayPwdForm, bindPhoneForm, bindEmailForm, settingsForm, redeemCode,
    activeRechargeItem, rechargeForm, txFilter, txLoading, txList, browseHistoryCount, recentHistoryItems,
    formatHistoryPrice, formatRelativeTime, redeemAvailableList, redeemHistoryList, fetchData, switchTxFilter,
    submitRedeemCode, openDirectRecharge, submitDirectRecharge, submitChangePassword, submitSetPayPassword,
    submitChangePayPassword, sendPhoneSmsCode, submitBindPhone, sendEmailVerifyCode, submitBindEmail,
    submitSaveSettings, handleSetDefaultReceivingAccount, handleDeleteReceivingAccount, openAddReceiving,
    openEditReceiving, submitAddReceivingAccount, handleLogout,
  })
}

export type ProfilePageVM = ReturnType<typeof useProfilePage>
