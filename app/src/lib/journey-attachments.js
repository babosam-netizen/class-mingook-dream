import { extractCanvaUrl, formatCanvaViewUrl } from './canva-embed.js'

export function safeAttachmentUrl(input) {
  if (typeof input !== 'string') return ''
  try {
    const url = new URL(extractCanvaUrl(input))
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

export function journeyAttachment(label, input, kind = 'link') {
  let url = safeAttachmentUrl(input)
  // 옛 업로드의 상대 경로만 허용한다. 화면/인쇄 시 실제 앱의 이미지 주소로 해석한다.
  if (!url && kind === 'image' && /^\/(?:class_democra\/)?uploads\/[\w.-]+$/.test(input || '')) url = input
  if (!url) return null
  const parsed = new URL(url, 'https://attachment.invalid')
  const canva = (parsed.hostname === 'canva.com' || parsed.hostname.endsWith('.canva.com')) && parsed.pathname.startsWith('/design/')
  if (canva) return { label, kind: 'canva', url: formatCanvaViewUrl(url) }
  return { label, kind: kind === 'image' || /\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(parsed.pathname) ? 'image' : 'link', url }
}

export function uniqueAttachments(...items) {
  const seen = new Set()
  return items.flat().filter((item) => {
    if (!item?.url || seen.has(item.url)) return false
    seen.add(item.url)
    return true
  })
}

export function recordAttachments(record) {
  const attachments = uniqueAttachments((Array.isArray(record.attachments) ? record.attachments : []).map((item) =>
    journeyAttachment(item?.label || '첨부 자료', item?.url, item?.kind)))
  return attachments.length ? attachments : uniqueAttachments(journeyAttachment('첨부 자료', record.url, record.type === 'poster' ? 'image' : 'link'))
}
