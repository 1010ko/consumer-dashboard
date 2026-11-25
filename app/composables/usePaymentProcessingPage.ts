import { useI18n } from '#imports'
import { formatMoney } from '~/utils/money'
import { paymentResultPath } from '~/utils/payment-result'

/**
 * 支付处理中：轮询支付 / 订单状态，到终态跳结果页；需要支付密码的方式在这里收密码，
 * 三方方式可重新打开收银台，也可取消支付。
 */
export function usePaymentProcessingPage() {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const orderApi = useOrderApi()
  const authApi = useAuthApi()
  const authStore = useAuthStore()
  const toast = useToast()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')

  // OKPay 拒收带 & 的回跳地址，回到这里时只带 paymentNo：凭支付单反查订单号（resolveOrderNo）
  const resolvedOrderNo = ref('')
  const orderNo = computed(() => (route.query.orderNo as string) || (route.query.orderId as string) || resolvedOrderNo.value)
  const paymentNo = computed(() => (route.query.paymentNo as string) || '')
  const queryMethodCode = computed(() => (route.query.methodCode as string) || (route.query.paymentMethod as string) || '')

  const orderDetail = ref<any>(null)
  // 轮询拿到的支付单：实扣金额（含手续费）在付款完成前只在支付单上
  const paymentInfo = ref<any>(null)
  let pollTimer: ReturnType<typeof setInterval> | undefined
  let isDisposed = false

  function clearPollTimer() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = undefined
    }
  }

  // Payment Password Modal
  const showPayPasswordModal = ref(false)
  const isPasswordSet = ref(true)
  const isCheckingPasswordStatus = ref(false)
  const payPassword = ref('')
  const confirmPayPassword = ref('')
  const payingWithPassword = ref(false)

  watch(payPassword, (v) => {
    const clean = v.replace(/\D/g, '').slice(0, 6)
    if (clean !== v) payPassword.value = clean
  })

  watch(confirmPayPassword, (v) => {
    const clean = v.replace(/\D/g, '').slice(0, 6)
    if (clean !== v) confirmPayPassword.value = clean
  })

  async function checkPasswordSetStatus() {
    if (!authStore.isLoggedIn || !isPasswordRequired.value) {
      isPasswordSet.value = false
      return
    }
    isCheckingPasswordStatus.value = true
    try {
      const p = await authApi.getProfile()
      isPasswordSet.value = Boolean(p.paymentPasswordSet)
    } catch {
      isPasswordSet.value = true
    } finally {
      isCheckingPasswordStatus.value = false
    }
  }

  const isPasswordRequired = computed(() => {
    if (route.query.needPassword === '1') return true
    const pm = (queryMethodCode.value || orderDetail.value?.paymentMethod || '').toUpperCase()
    return pm === 'BALANCE'
  })

  /** 收银台按钮：OKPay 已在本页外跳转过，带着 paymentNo 回来时不再显示 */
  const showCashierButton = computed(() => !paymentNo.value || queryMethodCode.value.toUpperCase() !== 'OKPAY')

  async function openPasswordModal() {
    payPassword.value = ''
    confirmPayPassword.value = ''
    showPayPasswordModal.value = true
    await checkPasswordSetStatus()
  }

  const productName = computed(() => {
    if (orderDetail.value?.items && orderDetail.value.items.length > 0) {
      const first = orderDetail.value.items[0]
      return first.productName || first.name || first.title || t('common.details')
    }
    return orderDetail.value?.brief?.productName || orderDetail.value?.brief?.name || t('common.details')
  })

  const payAmountDisplay = computed(() => {
    const d = orderDetail.value
    if (d?.chargedAmount) return formatMoney(d.chargedAmount, d.chargedCurrency || d.payCurrency || 'USD')
    if (paymentInfo.value?.chargedAmount) return formatMoney(paymentInfo.value.chargedAmount, paymentInfo.value.currency || 'USD')
    if (d?.payAmount) return formatMoney(d.payAmount, d.payCurrency || d.brief?.totalCurrency || 'USD')
    return formatMoney(d?.brief?.totalAmount || 0, d?.brief?.totalCurrency || 'USD')
  })

  /** 支付回跳地址：带上商城路径前缀，回来后仍落在本商城 */
  function storeUrl(path: string): string {
    return new URL(storeContext.path(path), window.location.origin).toString()
  }

  function goResult(payNo = paymentNo.value) {
    isDisposed = true
    clearPollTimer()
    router.replace(storeContext.path(paymentResultPath(orderNo.value, payNo)))
  }

  async function resolveOrderNo() {
    if (orderNo.value || !paymentNo.value) return
    try {
      if (!authStore.isLoggedIn) {
        await authStore.ensureGuestToken(storeContext.currentSlug.value)
      }
      resolvedOrderNo.value = (await orderApi.queryPaymentStatus(paymentNo.value)).orderNo || ''
    } catch {}
  }

  async function fetchOrderDetail() {
    if (!orderNo.value) return
    try {
      if (!authStore.isLoggedIn) {
        await authStore.ensureGuestToken(storeContext.currentSlug.value)
      }
      orderDetail.value = await orderApi.getOrderDetail(orderNo.value)
    } catch {}
  }

  /** 已有支付单时改走换方式接口 */
  function isExistingPaymentError(err: any): boolean {
    return ['PAY_STATUS_INVALID', 'PAYMENT_EXISTS', 'ALREADY_EXISTS'].some(s => err.reason?.includes(s) || err.message?.includes(s))
  }

  async function confirmPasswordPay() {
    if (payPassword.value.length !== 6) {
      toast.add({ title: t('orderConfirm.payPasswordInvalid'), color: 'warning' })
      return
    }

    if (!isPasswordSet.value) {
      if (confirmPayPassword.value.length !== 6) {
        toast.add({ title: t('profile.toastEnter6DigitPin'), color: 'warning' })
        return
      }
      if (payPassword.value !== confirmPayPassword.value) {
        toast.add({ title: t('profile.toastPinMismatch'), color: 'warning', icon: 'i-lucide-triangle-alert' })
        return
      }
    }

    if (!orderNo.value) return
    payingWithPassword.value = true
    try {
      if (!isPasswordSet.value) {
        await authApi.setPaymentPassword({ password: payPassword.value })
        isPasswordSet.value = true
        toast.add({ title: t('profile.toastPinSet'), color: 'success', icon: 'i-lucide-circle-check' })
      }

      const payReq = {
        orderNo: orderNo.value,
        methodCode: queryMethodCode.value || orderDetail.value?.paymentMethod || 'BALANCE',
        countryCode: orderDetail.value?.region || 'US',
        returnUrl: storeUrl(paymentResultPath(orderNo.value)),
        paymentPassword: payPassword.value,
      }
      let payInit: any
      try {
        payInit = await orderApi.initiatePayment(orderNo.value, payReq)
      } catch (err: any) {
        if (!isExistingPaymentError(err)) throw err
        payInit = await orderApi.switchPayMethod(orderNo.value, payReq)
      }
      showPayPasswordModal.value = false
      if (payInit?.clientActionPayload) {
        window.open(payInit.clientActionPayload, '_blank')
      } else {
        goResult(payInit?.paymentNo || '')
      }
    } catch (err: any) {
      if (
        err?.reason === 'PAYMENT_PASSWORD_NOT_SET' ||
        err?.message?.includes('尚未设置支付密码') ||
        err?.message?.includes('PAYMENT_PASSWORD_NOT_SET')
      ) {
        isPasswordSet.value = false
        payPassword.value = ''
        confirmPayPassword.value = ''
        showPayPasswordModal.value = true
        toast.add({
          title: t('profile.setPayPwdModalTitle'),
          description: t('orderConfirm.setPayPasswordDesc'),
          color: 'warning',
          icon: 'i-lucide-shield-alert',
        })
        return
      }
      toast.add({
        title: t('orderConfirm.passwordPayFailed'),
        description: err.message || t('orderConfirm.passwordPayFailedDesc'),
        color: 'error',
        icon: 'i-lucide-circle-x',
      })
    } finally {
      payingWithPassword.value = false
    }
  }

  async function handleGoToCashier() {
    if (!orderNo.value) return

    const countryCode = orderDetail.value?.region || 'US'
    let methodCode: string = queryMethodCode.value || orderDetail.value?.paymentMethod || ''
    if (!methodCode) {
      try {
        const res = await orderApi.listPayMethods(countryCode)
        methodCode = res?.items?.find(m => m.methodCode !== 'BALANCE')?.methodCode || ''
      } catch {}
    }
    if (!methodCode) {
      toast.add({ title: t('paymentProcessing.getCashierFailed'), color: 'error' })
      return
    }

    try {
      const isOKPay = methodCode.toUpperCase() === 'OKPAY'
      const payReq = {
        orderNo: orderNo.value,
        methodCode,
        countryCode,
        returnUrl: isOKPay
          ? storeUrl(`/payment-processing?orderNo=${encodeURIComponent(orderNo.value)}`)
          : storeUrl(paymentResultPath(orderNo.value)),
        paymentPassword: '',
      }
      let payInit: any
      try {
        payInit = await orderApi.initiatePayment(orderNo.value, payReq)
      } catch (err: any) {
        if (!isExistingPaymentError(err)) throw err
        payInit = await orderApi.switchPayMethod(orderNo.value, payReq)
      }
      if (isOKPay && payInit?.clientActionType === 'redirect' && payInit.clientActionPayload) {
        const target = new URL(payInit.clientActionPayload)
        if (!['https:', 'http:'].includes(target.protocol)) {
          throw new Error('Invalid payment redirect URL')
        }
        window.location.assign(target.href)
      } else if (payInit?.clientActionPayload) {
        clearPollTimer()
        pollTimer = setInterval(checkStatusManual, 3000)
        window.open(payInit.clientActionPayload, '_blank')
      } else {
        toast.add({ title: t('paymentProcessing.getCashierFailed'), color: 'error' })
      }
    } catch (err: any) {
      toast.add({ title: t('paymentProcessing.getCashierError') + (err.message || ''), color: 'error' })
    }
  }

  async function checkStatusManual(isManualClick = false) {
    if (isDisposed) {
      clearPollTimer()
      return
    }
    if (!paymentNo.value && !orderNo.value) return
    try {
      let status = ''
      let orderStatus = ''
      if (paymentNo.value) {
        const res = await orderApi.queryPaymentStatus(paymentNo.value)
        paymentInfo.value = res
        status = (res.status || '').toUpperCase()
        orderStatus = (res.orderStatus || '').toUpperCase()
      } else {
        await fetchOrderDetail()
        orderStatus = (orderDetail.value?.brief?.status || orderDetail.value?.status || '').toUpperCase()
      }

      if (isDisposed) {
        clearPollTimer()
        return
      }

      const done = ['SUCCEEDED', 'PAID', 'DELIVERED', 'COMPLETED', 'SUCCESS', 'FAILED', 'EXPIRED', 'CANCELED', 'CANCELLED']
      if (done.includes(status) || done.includes(orderStatus)) {
        clearPollTimer()
        goResult()
      } else if (isManualClick) {
        toast.add({ title: t('paymentProcessing.confirmingToast'), color: 'info' })
      }
    } catch {}
  }

  async function handleCancelPay() {
    isDisposed = true
    clearPollTimer()
    if (orderNo.value) {
      try {
        await orderApi.cancelPayment(orderNo.value)
        toast.add({ title: t('orders.orderCancelledToast'), color: 'neutral' })
      } catch {}
    }
    router.replace(storeContext.path('/orders'))
  }

  onMounted(async () => {
    await resolveOrderNo()
    if (isDisposed) return
    if (isPasswordRequired.value && authStore.isLoggedIn) {
      await Promise.allSettled([fetchOrderDetail(), checkPasswordSetStatus()])
      if (isDisposed) return
      openPasswordModal()
    } else {
      await fetchOrderDetail()
      if (isDisposed) return
      clearPollTimer()
      pollTimer = setInterval(checkStatusManual, 3000)
    }
  })

  onUnmounted(() => {
    isDisposed = true
    clearPollTimer()
  })

  return reactive({
    storeName, storeLogo, orderNo, orderDetail, showPayPasswordModal, payPassword, confirmPayPassword,
    isPasswordSet, isCheckingPasswordStatus, payingWithPassword,
    isPasswordRequired, showCashierButton, productName, payAmountDisplay,
    openPasswordModal, confirmPasswordPay, handleGoToCashier, checkStatusManual, handleCancelPay,
  })
}

export type PaymentProcessingPageVM = ReturnType<typeof usePaymentProcessingPage>
