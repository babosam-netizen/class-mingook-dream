import { useState } from 'react'
import { recordAttachments } from '../../lib/journey-attachments'
import { attachmentQr } from '../../lib/journey-attachment-qr'
import { formatCanvaEmbedUrl } from '../../lib/canva-embed'
import { resolveImageUrl } from '../../lib/legacy-image'

function Attachment({ attachment, printMode }) {
  const [preview, setPreview] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const url = new URL(attachment.kind === 'image' ? resolveImageUrl(attachment.url) : attachment.url,
    typeof window !== 'undefined' ? window.location.href : 'https://attachment.invalid').href
  const qr = printMode ? attachmentQr(url) : null
  return <figure className="journey-attachment">
    {attachment.kind === 'image' && !imageFailed && <a href={url} target="_blank" rel="noreferrer" className="journey-attachment-image-link">
      <img src={url} alt={attachment.label} className="journey-attachment-image" loading={printMode ? 'eager' : 'lazy'} onError={() => setImageFailed(true)} />
    </a>}
    {imageFailed && <p className="journey-attachment-unavailable">이미지를 불러오지 못했습니다. 원본 링크를 확인해 주세요.</p>}
    <figcaption className="journey-attachment-caption">
      <div className="journey-attachment-address">
        <strong>첨부 자료 · {attachment.label}</strong>
        <a href={url} target="_blank" rel="noreferrer" className="journey-record-link">{attachment.kind === 'canva' ? '캔바 원본 열기' : '첨부 원본 열기'}</a>
        <span className="journey-attachment-url">{url}</span>
      </div>
      {qr && <div className="journey-attachment-qr" style={{ '--qr-size': `${qr.sizeMm || 28}mm` }}>
        {qr.src ? <><img src={qr.src} alt={`${attachment.label} 원본 QR코드`} /><span>원본 보기</span></> : <span>{qr.error}</span>}
      </div>}
    </figcaption>
    {attachment.kind === 'canva' && !printMode && <>
      <button type="button" className="journey-attachment-toggle" aria-expanded={preview} onClick={() => setPreview(!preview)}>
        {preview ? '캔바 미리보기 접기' : '캔바 미리보기 펼치기'}
      </button>
      {preview && <div className="journey-attachment-frame"><iframe src={formatCanvaEmbedUrl(url)} title={`${attachment.label} 미리보기`} loading="lazy" allowFullScreen referrerPolicy="no-referrer" /></div>}
    </>}
  </figure>
}

export default function JourneyAttachments({ record, printMode = false }) {
  const attachments = recordAttachments(record)
  if (!attachments.length) return null
  return <div className="journey-attachments">{attachments.map((attachment) => <Attachment key={attachment.url} attachment={attachment} printMode={printMode} />)}</div>
}
