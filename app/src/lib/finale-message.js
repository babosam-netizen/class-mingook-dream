const LABELS = {
  phase1_essay: '📝 주장하는 글', phase1_poster: '🖼️ 포스터',
  phase2_candidate: '🗳️ 후보 등록·공약', phase2_support: '📣 지지 선언문', phase2_article: '📰 선거 기사',
  phase3_bill: '🏛️ 입법 법안', phase3_executive: '🏢 행정 정책', phase3_judicial: '⚖️ 사법 활동', phase3_article: '📰 국정 기사',
}

export function journeyActivityScores(students = {}) {
  const totals = {}
  Object.values(students).forEach((student) => Object.entries(student?.journeyRatings || {}).forEach(([key, value]) => {
    if (!value) return
    const base = key.match(/^(phase\d_[a-z]+)/)?.[1] || key
    totals[base] ||= { sum: 0, count: 0 }
    totals[base].sum += Number(value)
    totals[base].count += 1
  }))
  return Object.entries(totals).map(([key, { sum, count }]) => ({
    key, avg: sum / count, count, label: LABELS[key] || key,
    phase: Number(key.match(/^phase(\d)/)?.[1]) || 0,
  })).sort((a, b) => b.avg - a.avg)
}

export function finaleMessage({ customMessage, students = {}, coreIssue = '', countryName = '우리 반', className = '' }) {
  if (customMessage) return customMessage
  const highlights = journeyActivityScores(students).slice(0, 2).map((a) => a.label).join(', ')
  return `우리 반 ${countryName}(${className})은 ${coreIssue ? `"${coreIssue}" 문제를 중심으로 ` : ''}${highlights || '다양한 시민 활동'}을 통해 더 나은 나라를 함께 만들었습니다.\n\n앞으로 여러분이 살아갈 이 대한민국에서도 함께 문제들을 슬기롭게 해결하며, 모두가 행복한 나라를 만들어 가길 바랍니다. 🇰🇷`
}
