import type { CooperationType } from '~/components/BusinessCooperationModal.vue'

/** 页脚共享数据：门店标识、链接分组、社交链接、商务合作弹窗状态。版式归各模板的页脚组件。 */
export function useFooterLinks() {
  const { t } = useI18n()
  const storeContext = useStoreContext()
  const storeName = computed(() => storeContext.storeName.value)
  const storeLogo = computed(() => storeContext.store.value?.branding.logoUrl || '')
  const supportEmail = computed(() => storeContext.store.value?.customerServiceEmail || '')
  const { supportOpen } = useSidebar()
  const showBusinessModal = ref(false)
  const businessModalType = ref<CooperationType>('supply')

  function openBusinessModal(type: CooperationType) {
    businessModalType.value = type
    showBusinessModal.value = true
  }

  const groups = computed(() => [
    {
      title: t('nav.shop'),
      links: [
        { label: t('footer.allProducts'), to: storeContext.path('/products') },
        { label: t('footer.gameTopup'), to: storeContext.path('/products?category=game') },
        { label: t('footer.giftCards'), to: storeContext.path('/products?category=gift-card') },
        { label: t('footer.streaming'), to: storeContext.path('/products?category=video') },
      ],
    },
    {
      title: t('footer.help'),
      links: [
        { label: t('footer.faq'), to: storeContext.path('/customer-service') },
        { label: t('footer.orderTracking'), to: storeContext.path('/orders') },
        { label: t('footer.afterSale'), to: storeContext.path('/after-sale') },
        { label: t('footer.liveChat'), onClick: () => { supportOpen.value = true } },
      ],
    },
    {
      title: t('footer.businessCooperation'),
      links: [
        { label: t('footer.supplyCooperation'), onClick: () => openBusinessModal('supply') },
        { label: t('footer.businessAgent'), onClick: () => openBusinessModal('agent') },
        { label: t('footer.enterpriseCooperation'), onClick: () => openBusinessModal('enterprise') },
      ],
    },
    {
      title: t('footer.legal'),
      links: [
        { label: t('footer.termsOfUse'), to: storeContext.path('/customer-service?doc=terms') },
        { label: t('footer.privacyPolicy'), to: storeContext.path('/customer-service?doc=privacy') },
        { label: t('footer.refundPolicy'), to: storeContext.path('/customer-service?doc=refund') },
        { label: t('footer.cookiePolicy'), to: storeContext.path('/customer-service?doc=cookie') },
      ],
    },
  ])

  const socials = computed(() => Object.entries(storeContext.store.value?.socialLinks ?? {})
    .filter(([, href]) => /^https?:\/\//i.test(href))
    .map(([platform, href]) => ({
      label: platform,
      href,
      icon: platform === 'website' ? 'i-lucide-globe' : `i-simple-icons-${platform}`,
    })),
  )

  return { storeName, storeLogo, supportEmail, groups, socials, showBusinessModal, businessModalType }
}
