export function useStoreSupport() {
  const { t } = useI18n()
  const storeContext = useStoreContext()
  const email = computed(() => storeContext.store.value?.customerServiceEmail || '')
  const hours = computed(() => storeContext.store.value?.customerServiceHours || '')
  const socials = computed(() => Object.entries(storeContext.store.value?.socialLinks ?? {})
    .filter(([, href]) => /^https?:\/\//i.test(href))
    .map(([platform, href]) => ({
      label: platform,
      href,
      icon: platform === 'website' ? 'i-lucide-globe' : `i-simple-icons-${platform}`,
    })),
  )
  const channels = computed(() => [
    ...(email.value ? [{ title: t('customerService.emailUs'), desc: email.value, href: `mailto:${email.value}`, icon: 'i-lucide-mail' }] : []),
    ...socials.value.map(item => ({ title: item.label, desc: item.href, href: item.href, icon: item.icon })),
  ])
  return { email, hours, socials, channels }
}
