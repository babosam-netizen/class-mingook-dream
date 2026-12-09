import { journeyPageName, journeyPrintPageCss } from './journey-print-layout'
import JourneyRecordBook from '../components/phase4/JourneyRecordBook'
import decisionCss from '../components/phase4/journey-decision-summary.css?inline'
import css from '../components/phase4/journey-records.css?inline'

export async function printJourneyRecords(reports, title) {
  if (!reports.length) throw new Error('저장할 학생을 선택해 주세요.')
  // 비동기 작업 전에 창을 열어 브라우저의 팝업 차단을 피한다.
  const popup = window.open('', '_blank')
  if (!popup) throw new Error('PDF 저장 창이 차단되었습니다. 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.')
  popup.opener = null
  popup.document.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>학습 기록 준비 중</title></head><body><p>학습 기록을 준비하고 있습니다…</p></body></html>')
  popup.document.close()
  try {
    const { renderToStaticMarkup } = await import('react-dom/server.browser')
    if (popup.closed) throw new Error('PDF 저장 창이 닫혔습니다. 다시 눌러 주세요.')
    const markup = reports.map((report, index) => renderToStaticMarkup(
      <div className="journey-print-student" style={{ page: journeyPageName(index) }}><JourneyRecordBook {...report} printMode /></div>,
    )).join('')
    popup.document.body.innerHTML = ''
    popup.document.title = title
    const style = popup.document.createElement('style')
    style.textContent = css + decisionCss + journeyPrintPageCss(reports) + '\n@media screen { body { padding: 24px; } .journey-record-book { max-width: 900px; margin: 0 auto 48px; } }'
    popup.document.head.append(style)
    const toolbar = popup.document.createElement('div')
    toolbar.className = 'journey-print-toolbar'
    toolbar.textContent = `${reports.length}명 기록을 한 PDF로 저장합니다. 인쇄 대상에서 “PDF로 저장”을 선택하세요. 상단에는 나라 이름(없으면 반 이름), 하단에는 각 학생의 번호·이름이 표시됩니다. 학생마다 새 페이지에서 시작합니다.`
    const button = popup.document.createElement('button')
    button.textContent = 'PDF로 저장 / 인쇄'
    button.onclick = () => { popup.focus(); popup.print() }
    toolbar.append(button)
    popup.document.body.append(toolbar)
    popup.document.body.insertAdjacentHTML('beforeend', markup)
    await popup.document.fonts.ready
    await waitForAttachmentImages(popup.document)
    popup.focus()
    popup.print()
  } catch (error) {
    if (!popup.closed) popup.document.body.textContent = `학습 기록을 준비하지 못했습니다. 창을 닫고 다시 시도해 주세요. ${error.message}`
    throw error
  }
}


async function waitForAttachmentImages(document) {
  await Promise.all([...document.images].map((img) => new Promise((resolve) => {
    img.loading = 'eager'
    const finish = () => {
      clearTimeout(timer)
      img.removeEventListener('load', finish)
      img.removeEventListener('error', finish)
      if (!img.complete || !img.naturalWidth) {
        img.hidden = true
        img.style.display = 'none'
        const message = document.createElement('p')
        message.className = 'journey-attachment-unavailable'
        message.textContent = img.closest('.journey-attachment-qr') ? 'QR을 표시하지 못했습니다. 옆의 링크로 원본을 열어 주세요.' : '이미지를 불러오지 못했습니다. 아래 원본 링크를 확인해 주세요.'
        img.after(message)
      }
      resolve()
    }
    const timer = setTimeout(finish, 8000)
    img.addEventListener('load', finish, { once: true })
    img.addEventListener('error', finish, { once: true })
    if (img.complete) finish()
  })))
}
