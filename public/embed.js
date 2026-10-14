/**
 * Giftumo 活动嵌入脚本（原生 JS，无依赖）。企业官网用法：
 *
 *   <div id="giftumo"></div>
 *   <script src="https://<商城域名>/embed.js" data-mount="#giftumo" data-key="<pathKey>"
 *           data-activity="可选" data-base="可选" data-lang="可选"></script>
 *
 * - 商城地址：data-base（平台路径入口要带 /s/<slug>，如 https://site/s/<slug>）；不填 = 本脚本 src 的 origin（绑定域名）。
 * - 活动码：data-activity → 宿主地址 ?a= → 宿主路径最后一段。
 * - 界面语言：data-lang → 宿主 <html lang> → 浏览器语言，作为 lang 传给活动页（不支持的语言活动页回退商城默认）。
 * - 个人凭证：宿主地址的 gt，脚本一开始（任何提前返回之前）读取并用 history.replaceState 从地址栏去掉
 *   （防外泄/被分享），作为 t 传给活动页。
 * - iframe 高度由活动页 postMessage 驱动；只接受来自商城 origin、且来源是本 iframe 的消息。
 *   不禁 iframe 内部滚动：收不到高度消息时（如来源校验失败）内容仍可滚动查看，不会被截断卡死。
 *   ready / claimed 以 CustomEvent `giftumo:<type>` 派发到挂载元素，供企业埋点。
 */
(function () {
  var pageUrl = new URL(location.href)
  var gt = pageUrl.searchParams.get('gt') || ''
  if (pageUrl.searchParams.has('gt')) {
    pageUrl.searchParams.delete('gt')
    history.replaceState(history.state, '', pageUrl.pathname + pageUrl.search + pageUrl.hash)
  }

  var script = document.currentScript || document.querySelector('script[src*="embed.js"][data-key]')
  if (!script) return
  var data = script.dataset

  var base = (data.base || new URL(script.src, location.href).origin).replace(/\/+$/, '')
  var shopOrigin = new URL(base, location.href).origin

  var activity = data.activity || pageUrl.searchParams.get('a') || pageUrl.pathname.split('/').filter(Boolean).pop() || ''
  var pathKey = data.key || ''
  if (!pathKey || !activity) {
    console.error('[giftumo] data-key and activity code are required')
    return
  }

  var mount = data.mount ? document.querySelector(data.mount) : null
  if (!mount) {
    mount = document.createElement('div')
    script.parentNode.insertBefore(mount, script)
  }

  var src = base + '/e/' + encodeURIComponent(pathKey) + '/' + encodeURIComponent(activity) + '?embed=1'
  if (gt) src += '&t=' + encodeURIComponent(gt)
  var lang = data.lang || document.documentElement.lang || navigator.language || ''
  if (lang) src += '&lang=' + encodeURIComponent(lang)

  var iframe = document.createElement('iframe')
  iframe.src = src
  iframe.title = 'Giftumo'
  iframe.style.cssText = 'display:block;width:100%;height:480px;border:0;'
  mount.appendChild(iframe)

  window.addEventListener('message', function (event) {
    if (event.origin !== shopOrigin || event.source !== iframe.contentWindow) return
    var msg = event.data
    if (!msg || msg.source !== 'giftumo') return
    if (msg.type === 'resize') {
      var height = Number(msg.height)
      if (height > 0) iframe.style.height = Math.ceil(height) + 'px'
    } else if (msg.type === 'ready' || msg.type === 'claimed') {
      mount.dispatchEvent(new CustomEvent('giftumo:' + msg.type, { detail: msg }))
    }
  })
})()
