/**
 * Tiny safe markdown renderer for community posts.
 * Security model: HTML is escaped FIRST, then a whitelisted markdown subset is
 * converted. No raw HTML ever passes through; only http(s) and same-origin
 * /media/ URLs are allowed.
 */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeUrl(url: string): string | null {
  const u = String(url || '').trim()
  if (/^https?:\/\/\S+$/i.test(u)) return u.replace(/"/g, '%22')
  if (/^\/media\/[A-Za-z0-9._-]+$/.test(u)) return u
  return null
}

type BlockList = { type: 'ul' | 'ol'; items: string[] }

export function renderMarkdown(source: string): string {
  const raw = String(source ?? '').replace(/\r\n/g, '\n')
  let text = escapeHtml(raw)
  const blocks: string[] = []
  const stash = (html: string) => {
    blocks.push(html)
    return `\u0000${blocks.length - 1}\u0000`
  }

  // fenced code blocks
  text = text.replace(/```[^\n]*\n[\s\S]*?```/g, (match) => {
    const inner = match.replace(/^```[^\n]*\n/, '').replace(/```$/, '')
    return stash(`<pre class="md-pre"><code>${inner}</code></pre>`)
  })
  // inline code
  text = text.replace(/`([^`\n]+)`/g, (_m, code: string) => stash(`<code class="md-code">${code}</code>`))
  // uploaded video: [video](/media/name.mp4|webm)
  text = text.replace(/\[video\]\(([^)\s]+)\)/gi, (_m, url: string) => {
    const safe = safeUrl(url)
    if (!safe || !/\.(mp4|webm)(?:[?#].*)?$/i.test(safe)) return 'ویدیو'
    return stash(`<video class="md-video" controls playsinline preload="metadata" src="${safe}"></video>`)
  })
  // images: ![alt](url)
  text = text.replace(/!\[([^\]\n]*)\]\(([^)\s]+)\)/g, (_m, alt: string, url: string) => {
    const safe = safeUrl(url)
    if (!safe) return alt
    return stash(
      `<a class="md-image-link" href="${safe}" target="_blank" rel="noopener" data-lightbox="${safe}">` +
      `<img class="md-image" src="${safe}" alt="${alt}" loading="lazy" draggable="false"></a>`
    )
  })
  // links: [label](url)
  text = text.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => {
    const safe = safeUrl(url)
    if (!safe) return label
    return `<a class="md-link" href="${safe}" target="_blank" rel="noopener">${label}</a>`
  })
  // emphasis: bold, underline, italic
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/__([^_\n]+)__/g, '<u>$1</u>')
  text = text.replace(/(^|[\s(>])\*([^*\n]+)\*(?=$|[\s.,;:!?!)<])/g, '$1<em>$2</em>')

  // block-level pass
  const lines = text.split('\n')
  let html = ''
  let para: string[] = []
  let quote: string[] = []
  let list: BlockList | null = null

  const flushPara = () => { if (para.length) { html += `<p>${para.join('<br>')}</p>`; para = [] } }
  const flushList = () => { if (list) { html += `<${list.type} class="md-list">` + list.items.map((i) => `<li>${i}</li>`).join('') + `</${list.type}>`; list = null } }
  const flushQuote = () => { if (quote.length) { html += `<blockquote class="md-quote">${quote.join('<br>')}</blockquote>`; quote = [] } }
  const flushAll = () => { flushPara(); flushList(); flushQuote() }

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) { flushAll(); continue }
    const codeOnly = trimmed.match(/^\u0000(\d+)\u0000$/)
    if (codeOnly) { flushAll(); html += blocks[Number(codeOnly[1])] ?? ''; continue }
    const quoted = trimmed.match(/^&gt;\s?(.*)$/)
    if (quoted) { flushPara(); flushList(); quote.push(quoted[1]); continue }
    const bullet = trimmed.match(/^[-*]\s+(.*)$/)
    if (bullet) { flushPara(); flushQuote(); if (!list || list.type !== 'ul') { flushList(); list = { type: 'ul', items: [] } } list.items.push(bullet[1]); continue }
    const ordered = trimmed.match(/^\d+[.)]\s+(.*)$/)
    if (ordered) { flushPara(); flushQuote(); if (!list || list.type !== 'ol') { flushList(); list = { type: 'ol', items: [] } } list.items.push(ordered[1]); continue }
    flushList(); flushQuote(); para.push(trimmed)
  }
  flushAll()
  html = html.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => blocks[Number(i)] ?? '')
  return html
}
