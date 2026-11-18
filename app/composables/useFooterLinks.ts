/** 页脚共享数据：门店标识、链接分组、社交链接。版式归各模板的页脚组件。 */
export function useFooterLinks() {
  const { t } = useI18n()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')
  const supportEmail = computed(() => storeContext.store.value?.customerServiceEmail || '')
  // 客服时间取商城配置；未配置不展示（此前写死「9:00–23:00 GMT+8」，对海外商城是错的）
  const serviceHours = computed(() => storeContext.store.value?.customerServiceHours || '')
  const { socials } = useStoreSupport()
  const { supportOpen } = useSidebar()
  const { openBusinessModal } = useBusinessModal()
  const { isTelegram } = useTelegramMode()

  const { categories, fetchCategories } = useAppShell()

  const { policies, fetchPolicies } = useStorePolicies()
  const { openPolicyModal } = usePolicyModal()

  onMounted(() => {
    if (!categories.value?.length) {
      fetchCategories()
    }
    fetchPolicies()
  })

  const shopLinks = computed(() => {
    const all = { label: t('footer.allProducts'), to: storeContext.path('/products') }
    const catLinks = (categories.value || []).map(c => ({
      label: c.name,
      to: storeContext.path(`/products?category=${c.id}`),
    }))
    return [all, ...catLinks]
  })

  const groups = computed(() => [
    {
      title: t('nav.shop'),
      links: shopLinks.value,
    },
    {
      title: t('footer.help'),
      links: [
        { label: t('footer.faq'), to: storeContext.path('/help') },
        { label: t('footer.orderTracking'), to: storeContext.path('/order-lookup') },
        { label: t('footer.afterSale'), to: storeContext.path('/after-sale') },
        { label: t('help.contact'), onClick: () => { supportOpen.value = true } },
      ],
    },
    {
      title: t('footer.business'),
      links: [
        { label: t('business.applyNow'), onClick: () => { openBusinessModal('supplier') } },
        { label: t('business.supplier'), onClick: () => { openBusinessModal('supplier') } },
        { label: t('business.agency'), onClick: () => { openBusinessModal('agency') } },
        { label: t('business.enterprise'), onClick: () => { openBusinessModal('enterprise') } },
      ],
    },
    {
      title: t('footer.legal'),
      links: [
        {
          label: t('footer.termsOfUse'),
          onClick: () => { openPolicyModal('terms') },
        },
        {
          label: t('footer.privacyPolicy'),
          onClick: () => { openPolicyModal('privacy') },
        },
        { label: t('footer.refundPolicy'), to: storeContext.path('/customer-service?doc=refund') },
        { label: t('footer.cookiePolicy'), to: storeContext.path('/customer-service?doc=cookie') },
      ],
    },
  ])

  // Telegram 只读浏览模式：去掉指向未开放页面的链接（弹窗类保留），空组整组隐藏
  const visibleGroups = computed(() => isTelegram.value
    ? groups.value
      .map(g => ({ ...g, links: g.links.filter(l => !l.to || isTelegramAllowedPath(l.to)) }))
      .filter(g => g.links.length)
    : groups.value)

  return { storeName, storeLogo, supportEmail, serviceHours, groups: visibleGroups, socials }
}
