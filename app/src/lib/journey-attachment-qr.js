import QRCode from 'qrcode'
import { safeAttachmentUrl } from './journey-attachments.js'

const cache = new Map()

// SVG는 인쇄해도 선명하고 외부 QR 서비스에 첨부 주소를 전송하지 않는다.
export function attachmentQr(input) {
  const url = safeAttachmentUrl(input)
  if (!url) return { error: 'QR로 만들 수 없는 주소입니다.' }
  if (cache.has(url)) return cache.get(url)
  try {
    const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' })
    const quiet = 4
    const size = modules.size + quiet * 2
    const path = []
    for (let row = 0; row < modules.size; row++) {
      for (let col = 0; col < modules.size; col++) {
        if (modules.get(row, col)) path.push(`M${col + quiet} ${row + quiet}h1v1h-1z`)
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#000" d="${path.join('')}"/></svg>`
    const result = { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, sizeMm: Math.max(28, Math.ceil(size * 0.38)) }
    if (cache.size >= 256) cache.delete(cache.keys().next().value)
    cache.set(url, result)
    return result
  } catch {
    return { error: '주소가 너무 길어 QR을 만들지 못했습니다. 하이퍼링크로 열어 주세요.' }
  }
}
