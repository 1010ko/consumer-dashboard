/**
 * 商城首页 CUSTOM 板块富文本的前端白名单过滤（纵深防御：后端写入时已用 bluemonday 过滤过）。
 *
 * 不用 DOMParser：服务端渲染没有 DOM，两端各用一套实现会产出不同 HTML，hydration 对不上。
 * 这里是一个不依赖 DOM 的小扫描器，两端输出一致。安全性不靠「解析得和浏览器一样准」，
 * 而靠重新序列化：只输出白名单标签，属性值先解码、校验、再整体转义，文本里的 < > 一律转义，
 * 扫描器即使对畸形输入理解偏了，最坏也只是丢字或多出纯文本，产不出标签或可执行属性。
 */

const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'a', 'img', 'blockquote',
])
const VOID_TAGS = new Set(['br', 'img'])
/** 这些标签连同内容一起丢弃（脚本、样式、嵌入内容）。 */
const DROP_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'textarea',
  'title', 'svg', 'math', 'xmp', 'noembed', 'noframes', 'select', 'frameset',
])
const LINK_REL = 'nofollow noopener noreferrer'

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', colon: ':', sol: '/',
  tab: '\t', newline: '\n', nbsp: ' ', period: '.', lpar: '(', rpar: ')',
}

function isNameChar(char: string): boolean {
  return /[A-Za-z0-9-]/.test(char)
}

function isSpace(char: string): boolean {
  return char === ' ' || char === '\t' || char === '\n' || char === '\r' || char === '\f'
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 文本节点：保留合法实体（实体在文本里不会变成标签），其余 & < > 转义。 */
function escapeText(value: string): string {
  return value
    .replace(/&(?![A-Za-z][A-Za-z0-9]*;|#[0-9]+;|#[xX][0-9A-Fa-f]+;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function decodeEntities(value: string): string {
  return value.replace(/&(#[0-9]+|#[xX][0-9A-Fa-f]+|[A-Za-z]+);?/g, (match, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? Number.parseInt(body.slice(2), 16) : Number(body.slice(1))
      return code > 0 && code <= 0x10FFFF ? String.fromCodePoint(code) : ''
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match
  })
}

/** 浏览器解析 URL 时会去掉首尾空白/控制字符和中间的制表、换行，这里先同样处理再校验。 */
function safeUrl(raw: string, allowRelative: boolean): string {
  const url = decodeEntities(raw).replace(/[\t\n\r]/g, '').replace(/^[\u0000- ]+|[\u0000- ]+$/g, '')
  if (/^https?:\/\//i.test(url)) return url
  if (allowRelative && /^[/#?]/.test(url) && !url.startsWith('//')) return url
  return ''
}

interface ParsedTag {
  name: string
  closing: boolean
  attrs: Record<string, string>
  end: number
}

/** 从 start（指向 '<'）解析一个标签；不是标签返回 null。 */
function parseTag(html: string, start: number): ParsedTag | null {
  let pos = start + 1
  const closing = html[pos] === '/'
  if (closing) pos++
  if (!/[A-Za-z]/.test(html[pos] || '')) return null
  let name = ''
  while (pos < html.length && isNameChar(html[pos]!)) name += html[pos++]
  const attrs: Record<string, string> = {}
  while (pos < html.length) {
    while (pos < html.length && (isSpace(html[pos]!) || html[pos] === '/')) pos++
    if (pos >= html.length || html[pos] === '>') break
    let attrName = ''
    while (pos < html.length && !isSpace(html[pos]!) && !'/>='.includes(html[pos]!)) attrName += html[pos++]
    while (pos < html.length && isSpace(html[pos]!)) pos++
    let attrValue = ''
    if (html[pos] === '=') {
      pos++
      while (pos < html.length && isSpace(html[pos]!)) pos++
      const quote = html[pos]
      if (quote === '"' || quote === '\'') {
        const close = html.indexOf(quote, pos + 1)
        const stop = close === -1 ? html.length : close
        attrValue = html.slice(pos + 1, stop)
        pos = stop + 1
      } else {
        while (pos < html.length && !isSpace(html[pos]!) && html[pos] !== '>') attrValue += html[pos++]
      }
    }
    if (attrName) {
      const key = attrName.toLowerCase()
      if (!(key in attrs)) attrs[key] = attrValue
    }
  }
  return { name: name.toLowerCase(), closing, attrs, end: Math.min(pos + 1, html.length) }
}

function openTag(tag: ParsedTag): string {
  if (tag.name === 'a') {
    const href = safeUrl(tag.attrs.href ?? '', true)
    const target = ['_blank', '_self'].includes((tag.attrs.target ?? '').toLowerCase())
      ? ` target="${tag.attrs.target!.toLowerCase()}"`
      : ''
    return `<a${href ? ` href="${escapeHtml(href)}"` : ''} rel="${LINK_REL}"${target}>`
  }
  if (tag.name === 'img') {
    const src = safeUrl(tag.attrs.src ?? '', false)
    if (!src) return ''
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(decodeEntities(tag.attrs.alt ?? ''))}">`
  }
  return `<${tag.name}>`
}

export function sanitizeRichHtml(html: string): string {
  if (!html) return ''
  const out: string[] = []
  const stack: string[] = []
  let pos = 0
  while (pos < html.length) {
    const lt = html.indexOf('<', pos)
    if (lt === -1) {
      out.push(escapeText(html.slice(pos)))
      break
    }
    if (lt > pos) out.push(escapeText(html.slice(pos, lt)))
    pos = lt

    if (html.startsWith('<!--', pos)) {
      const close = html.indexOf('-->', pos + 4)
      pos = close === -1 ? html.length : close + 3
      continue
    }
    if (html[pos + 1] === '!' || html[pos + 1] === '?') {
      const close = html.indexOf('>', pos)
      pos = close === -1 ? html.length : close + 1
      continue
    }
    const tag = parseTag(html, pos)
    if (!tag) {
      out.push('&lt;')
      pos++
      continue
    }
    pos = tag.end

    if (!tag.closing && DROP_CONTENT_TAGS.has(tag.name)) {
      const close = html.toLowerCase().indexOf(`</${tag.name}`, pos)
      if (close === -1) break
      pos = close
      const closeTag = parseTag(html, close)
      pos = closeTag ? closeTag.end : close + tag.name.length + 2
      continue
    }
    if (!ALLOWED_TAGS.has(tag.name)) continue

    if (tag.closing) {
      const index = stack.lastIndexOf(tag.name)
      if (index === -1) continue
      while (stack.length > index) out.push(`</${stack.pop()}>`)
      continue
    }
    const opened = openTag(tag)
    if (!opened) continue
    out.push(opened)
    if (!VOID_TAGS.has(tag.name)) stack.push(tag.name)
  }
  while (stack.length) out.push(`</${stack.pop()}>`)
  return out.join('')
}
