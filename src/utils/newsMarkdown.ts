function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/** Small safe Markdown renderer: raw HTML is escaped and links are restricted to http(s). */
export function renderMarkdownSafe(source: string): string {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n')
  const html: string[] = []
  let list: 'ul' | 'ol' | null = null
  const closeList = () => { if (list) { html.push(`</${list}>`); list = null } }
  const inline = (raw: string) => {
    let value = escapeHtml(raw)
    value = value.replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    value = value.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_match, label: string, url: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`)
    return value
  }
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) { closeList(); continue }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line)
    if (heading) { closeList(); const level = heading[1]?.length ?? 1; html.push(`<h${level + 1}>${inline(heading[2] ?? '')}</h${level + 1}>`); continue }
    const unordered = /^[-*]\s+(.+)$/.exec(line)
    const ordered = /^\d+[.)]\s+(.+)$/.exec(line)
    if (unordered || ordered) {
      const next = unordered ? 'ul' : 'ol'
      if (list !== next) { closeList(); html.push(`<${next}>`); list = next }
      html.push(`<li>${inline((unordered?.[1] ?? ordered?.[1]) ?? '')}</li>`)
      continue
    }
    closeList()
    if (/^---+$/.test(line)) { html.push('<hr>'); continue }
    html.push(`<p>${inline(line)}</p>`)
  }
  closeList()
  return html.join('')
}
