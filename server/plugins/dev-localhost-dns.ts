import dns from 'node:dns'

/**
 * 仅本地开发：浏览器把 <名称>.localhost 解析到本机（单点登录联调用 de.localhost / m0001.acct.localhost 这类
 * 开发域名区分不同商城与账户中心），Node 在 Windows 上却解析不了，SSR 同源请求接口会 ENOTFOUND。
 * 这里让 SSR 进程对 *.localhost 的解析与浏览器一致；生产构建不包含。
 */
export default defineNitroPlugin(() => {
  if (!import.meta.dev) return
  const original = dns.lookup
  const patched = ((hostname: string, options: any, callback?: any) => {
    if (typeof hostname === 'string' && hostname.toLowerCase().endsWith('.localhost')) {
      const cb = typeof options === 'function' ? options : callback
      const opts = typeof options === 'object' && options ? options : {}
      if (opts.all) return cb(null, [{ address: '127.0.0.1', family: 4 }])
      return cb(null, '127.0.0.1', 4)
    }
    return (original as any)(hostname, options, callback)
  }) as typeof dns.lookup
  dns.lookup = patched
})
