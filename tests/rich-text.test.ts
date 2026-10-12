import assert from 'node:assert/strict'
import test from 'node:test'

import { sanitizeRichHtml } from '../app/utils/rich-text.ts'

test('rich text keeps allowlisted formatting', () => {
  assert.equal(
    sanitizeRichHtml('<h2>Title</h2><p>Hi <strong>there</strong> <em>you</em><br/>x</p><ul><li>a</li><li>b</li></ul><blockquote>q</blockquote>'),
    '<h2>Title</h2><p>Hi <strong>there</strong> <em>you</em><br>x</p><ul><li>a</li><li>b</li></ul><blockquote>q</blockquote>',
  )
  assert.equal(sanitizeRichHtml('Tom &amp; Jerry &lt;3 & 1 < 2'), 'Tom &amp; Jerry &lt;3 &amp; 1 &lt; 2')
})

test('rich text drops scripts, event handlers, styles and unknown tags', () => {
  assert.equal(sanitizeRichHtml('<p onclick="x()" style="color:red">a</p><script>alert(1)</script>b'), '<p>a</p>b')
  assert.equal(sanitizeRichHtml('<img src="x" onerror="alert(1)">'), '')
  assert.equal(sanitizeRichHtml('<img src="https://e.com/a.png" onerror="alert(1)" alt="A&quot;B">'), '<img src="https://e.com/a.png" alt="A&quot;B">')
  assert.equal(sanitizeRichHtml('<div><span>t</span></div><iframe src="https://e.com">x</iframe><style>p{}</style>'), 't')
  assert.equal(sanitizeRichHtml('<scr<script>ipt>alert(1)</script>'), 'ipt&gt;alert(1)')
  assert.equal(sanitizeRichHtml('<!-- c --><svg><script>1</script></svg>ok<script>never closed'), 'ok')
  assert.equal(sanitizeRichHtml('<p>unclosed <strong>bold'), '<p>unclosed <strong>bold</strong></p>')
  assert.equal(sanitizeRichHtml('</p>stray</li>'), 'stray')
})

test('rich text links only allow http(s)/relative urls and force rel', () => {
  const rel = 'rel="nofollow noopener noreferrer"'
  assert.equal(sanitizeRichHtml('<a href="https://e.com/?a=1&amp;b=2" rel="opener" target="_blank">x</a>'), `<a href="https://e.com/?a=1&amp;b=2" ${rel} target="_blank">x</a>`)
  assert.equal(sanitizeRichHtml('<a href="/s/demo/products">x</a>'), `<a href="/s/demo/products" ${rel}>x</a>`)
  for (const bad of ['javascript:alert(1)', 'java&#x09;script:alert(1)', ' JaVaScRiPt&colon;alert(1)', 'data:text/html,1', '//evil.com', 'vbscript:x']) {
    assert.equal(sanitizeRichHtml(`<a href="${bad}">x</a>`), `<a ${rel}>x</a>`, bad)
  }
  assert.equal(sanitizeRichHtml('<img src="/local.png">'), '')
  assert.equal(sanitizeRichHtml('<a href=https://e.com/"onmouseover=alert(1)>x</a>'), `<a href="https://e.com/&quot;onmouseover=alert(1)" ${rel}>x</a>`)
})
