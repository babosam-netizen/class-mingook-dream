import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJourneyRecords, JOURNEY_SOURCES } from '../src/lib/journey-records.js'
import { journeyAttachment, recordAttachments, uniqueAttachments } from '../src/lib/journey-attachments.js'
import { attachmentQr } from '../src/lib/journey-attachment-qr.js'

const canva = (id, suffix = 'view') => `https://www.canva.com/design/${id}/${suffix}`
const students = { mine: { number: 1, nickname: '시민', groupId: 'new' }, other: { number: 2, nickname: '다른 시민' } }
const groups = { old: { members: {} }, new: { members: { mine: true } } }
const fixture = {
  groupHistory: { mine: { h: { from: 'old', to: 'new', cutoff: 32 } } },
  posters: {
    p: { groupId: 'old', imageUrl: 'https://example.com/uploads/poster.jpg', canvaUrl: canva('CAMPAIGN') },
    others: { groupId: 'new', imageUrl: 'https://example.com/other.jpg' },
  },
  candidates: { old: { leaderStudentId: 'other', posterCanvaUrl: canva('ELECTION'), canvaUrl: canva('PLEDGES'), videoCanvaUrl: canva('VIDEO', 'watch') } },
  journalistNewspapers: { old: { groupId: 'old', title: '기자단 신문', canvaUrl: canva('NEWSPAPER') } },
  reflections: {
    r: { authorStudentId: 'mine', finalEssay: '내 글', canvaUrl: canva('CARDNEWS') },
    other: { authorStudentId: 'other', isPrivate: true, canvaUrl: canva('PRIVATE') },
  },
}
const build = (data = fixture, roster = students) => buildJourneyRecords({ data, students: roster, groups, studentId: 'mine' })

test('캠페인 이미지·선거 캔바 3종을 활동한 당시 여정에 첨부한다', () => {
  const records = build()
  const poster = records.find((r) => r.id === 'poster/p')
  assert.equal(poster.section, 'p1')
  assert.deepEqual(poster.attachments.map((a) => a.kind), ['canva', 'image'])
  const candidate = records.find((r) => r.id === 'candidate/old')
  assert.equal(candidate.section, 'p2')
  assert.deepEqual(candidate.attachments.map((a) => a.label), ['선거 포스터', '공약 카드뉴스', '후보 홍보 영상'])
  assert.equal(candidate.shared, true)
  assert.ok(!records.some((r) => r.id === 'poster/others'))
})
test('기자단 신문과 정리글 캔바도 같은 소속·개인정보 기준으로 수집한다', () => {
  const records = build()
  assert.ok(JOURNEY_SOURCES.includes('journalistNewspapers'))
  assert.equal(records.find((r) => r.type === 'newspaper').section, 'p2')
  assert.equal(records.find((r) => r.id === 'reflection/r').attachments[0].url, canva('CARDNEWS'))
  assert.ok(!JSON.stringify(records).includes('PRIVATE'))
})
test('학생 정보에만 저장된 카드뉴스도 네 번째 여정에 보존하고 동일 자료는 중복하지 않는다', () => {
  const roster = { ...students, mine: { ...students.mine, canvaCardNewsUrl: canva('ONLY-STUDENT') } }
  const card = build(fixture, roster).find((r) => r.type === 'cardnews')
  assert.equal(card.section, 'p4')
  assert.equal(card.attachments[0].url, canva('ONLY-STUDENT'))
  assert.equal(card.at, 0)
  const same = { ...students, mine: { ...students.mine, canvaCardNewsUrl: canva('CARDNEWS', 'edit') + '?embed' } }
  assert.ok(!build(fixture, same).some((r) => r.type === 'cardnews'))
})
test('임베드 코드·편집 주소는 안전한 원본 보기 주소로 정리한다', () => {
  const a = journeyAttachment('캔바', `<iframe src="${canva('CANVA', 'edit')}?embed"></iframe>`)
  assert.equal(a.kind, 'canva')
  assert.equal(a.url, canva('CANVA'))
  assert.equal(uniqueAttachments(a, journeyAttachment('중복', canva('CANVA') + '?embed')).length, 1)
  assert.equal(journeyAttachment('이미지', '/uploads/old.jpg', 'image').url, '/uploads/old.jpg')
})
test('스크립트 주소·유사 도메인은 캔바 임베드로 사용하지 않는다', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,hi', '//bad.example/a', '/uploads/../secret']) assert.equal(journeyAttachment('자료', url, 'image'), null)
  assert.equal(journeyAttachment('자료', 'https://canva.com.bad.example/design/ID/view').kind, 'link')
  assert.equal(journeyAttachment('자료', 'https://www.canva.com.evil/design/ID/view').kind, 'link')
  assert.equal(recordAttachments({ type: 'poster', url: 'https://example.com/old.jpg' })[0].kind, 'image')
  assert.equal(recordAttachments({ attachments: [null], url: 'https://example.com/a' }).length, 1)
})
test('삭제된 자료는 첨부도 내보내지 않고 원본 객체를 변경하지 않는다', () => {
  const data = structuredClone(fixture)
  data.posters.p.status = 'deleted'
  const before = JSON.stringify(data)
  assert.ok(!build(data).some((r) => r.id === 'poster/p'))
  assert.equal(JSON.stringify(data), before)
})
test('PDF QR은 외부 요청이 없는 SVG이며 링크 주소별로 구분되고 실패를 알린다', () => {
  const qr = attachmentQr(canva('SCAN'))
  assert.match(qr.src, /^data:image\/svg\+xml/)
  const svg = decodeURIComponent(qr.src.split(',')[1])
  assert.match(svg, /viewBox=/)
  assert.match(svg, /fill="#fff"/)
  assert.ok(qr.sizeMm >= 28)
  assert.notEqual(qr.src, attachmentQr(canva('OTHER')).src)
  assert.ok(attachmentQr('javascript:alert(1)').error)
  assert.ok(attachmentQr('https://example.com/' + 'x'.repeat(5000)).error)
})
