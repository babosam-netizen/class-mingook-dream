import { studentLabel } from './student-identity.js'

const label = (value) => typeof value === 'string' ? value.normalize('NFC').replace(/\s+/g, ' ').trim() : ''
function cssString(value) {
  return '"' + Array.from(value, (char) => {
    if (char === '"' || char === '\\') return '\\' + char
    const code = char.codePointAt(0)
    return code < 32 || code === 127 ? `\\${code.toString(16)} ` : char
  }).join('') + '"'
}

export function journeyPrintLabels(report = {}) {
  const place = label(report.countryName) || label(report.className) || '학급'
  return {
    header: `${place} · 나의 민주시민 성장기록`,
    footer: label(studentLabel(report.student, report.studentId)),
  }
}

export function journeyPageName(index) {
  return `journey-report-${index + 1}`
}

// 학생마다 다른 이름의 페이지를 사용해, 긴 글이 여러 장이어도 바닥글이 섞이지 않는다.
export function journeyPrintPageCss(reports) {
  return reports.map((report, index) => {
    const { header, footer } = journeyPrintLabels(report)
    return `@page ${journeyPageName(index)} {
      size: A4;
      margin: 16mm 14mm;
      font-family: system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif;
      color: #475569;
      @top-left { content: none; }
      @top-center { content: ${cssString(header)}; font-size: 9pt; font-weight: 600; vertical-align: middle; }
      @top-right { content: none; }
      @bottom-left { content: ${cssString(footer)}; font-size: 9pt; vertical-align: middle; }
      @bottom-center { content: none; }
      @bottom-right { content: counter(page) ' / ' counter(pages); font-size: 8pt; vertical-align: middle; }
    }`
  }).join('\n')
}
