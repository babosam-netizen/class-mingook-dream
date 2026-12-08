import { journeyActivityInfo, journeyMessageText } from './journey-labels.js'

export function journeyActivityScores(students = {}) {
  const totals = {}
  Object.values(students).forEach((student) => Object.entries(student?.journeyRatings || {}).forEach(([key, value]) => {
    if (!value) return
    const activity = journeyActivityInfo(key)
    totals[activity.key] ||= { ...activity, sum: 0, count: 0 }
    totals[activity.key].sum += Number(value)
    totals[activity.key].count += 1
  }))
  return Object.values(totals).map(({ key, label, phase, sum, count }) => ({
    key, avg: sum / count, count, label, phase,
  })).sort((a, b) => b.avg - a.avg)
}

export function finaleMessage({ customMessage, students = {}, coreIssue = '', countryName = '우리 반', className = '' }) {
  if (customMessage) return journeyMessageText(customMessage)
  const highlights = journeyActivityScores(students).slice(0, 2).map((a) => a.label).join(', ')
  return `우리 반 ${countryName}(${className})은 ${coreIssue ? `"${coreIssue}" 문제를 중심으로 ` : ''}${highlights || '다양한 시민 활동'}을 통해 더 나은 나라를 함께 만들었습니다.\n\n앞으로 여러분이 살아갈 이 대한민국에서도 함께 문제들을 슬기롭게 해결하며, 모두가 행복한 나라를 만들어 가길 바랍니다. 🇰🇷`
}
