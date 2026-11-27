/**
 * Shared copy-to-clipboard helper.
 *
 * `navigator.clipboard` is only available in secure contexts (https / localhost).
 * The site is often served over plain http in production, where copy actions
 * silently throw "TypeError: Cannot read properties of undefined". This helper
 * degrades gracefully: async Clipboard API -> hidden textarea + execCommand ->
 * legacy IE clipboardData. Never throws; resolves false on total failure.
 */
export async function copyText(text: string): Promise<boolean> {
  const value = String(text ?? '')
  if (!value) return false

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch { /* fall through to legacy paths */ }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-1000px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    textarea.setSelectionRange(0, value.length)
    const ok = document.execCommand && document.execCommand('copy')
    document.body.removeChild(textarea)
    if (ok) return true
  } catch { /* fall through to legacy path */ }

  try {
    const legacy = (window as any).clipboardData
    if (legacy?.setData) {
      legacy.setData('Text', value)
      return true
    }
  } catch { /* give up */ }

  return false
}
