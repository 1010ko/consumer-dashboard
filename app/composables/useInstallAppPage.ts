/** 安装 App：PWA 安装提示与状态。卖点、平台步骤、FAQ 与滚动到步骤区归视图。 */
export function useInstallAppPage() {
  const { t } = useI18n()
  const { canPrompt, installed, platform, prompt } = useInstallApp()

  const prompting = ref(false)
  const promptHint = ref('')

  /**
   * 浏览器给不了安装提示时同步返回 false（并写好提示文案），由视图引导用户去看手动步骤；
   * 否则返回提示流程的 Promise。
   */
  function install(): Promise<void> | false {
    promptHint.value = ''
    if (!canPrompt.value) {
      promptHint.value = t('install.promptUnavailable')
      return false
    }
    prompting.value = true
    return (async () => {
      try {
        await prompt()
      } catch (error) {
        console.error('Failed to show the install prompt', error)
        promptHint.value = t('install.promptFailed')
      } finally {
        prompting.value = false
      }
    })()
  }

  return reactive({ installed, platform, prompting, promptHint, install })
}

export type InstallAppPageVM = ReturnType<typeof useInstallAppPage>
