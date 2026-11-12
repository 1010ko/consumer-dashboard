/** 页脚共享数据：门店标识、链接分组、社交链接。版式归各模板的页脚组件。 */
export function useFooterLinks() {
  const { t } = useI18n()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')
  const supportEmail = computed(() => storeContext.store.value?.customerServiceEmail || '')
  const { socials } = useStoreSupport()
  const { supportOpen } = useSidebar()
  const { openBusinessModal } = useBusinessModal()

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

  return { storeName, storeLogo, supportEmail, groups, socials }
}
