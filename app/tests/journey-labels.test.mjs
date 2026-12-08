import test from 'node:test'
import assert from 'node:assert/strict'
import { journeyActivityInfo, journeyChoiceLabel, journeyRatingLabel, journeySectionLabel } from '../src/lib/journey-labels.js'
import { finaleMessage, journeyActivityScores } from '../src/lib/finale-message.js'
import { buildJourneyRecords } from '../src/lib/journey-records.js'

const commentKeys = ['comment_-' + 'A'.repeat(19), 'comment_-' + 'B'.repeat(19)]
test('댓글 저장 번호가 마무리 메시지·하이라이트에 노출되지 않는다', () => {
  const students = { s: { journeyRatings: { [commentKeys[0]]: 5, [commentKeys[1]]: 3 } } }
  const before = JSON.stringify(students)
  const scores = journeyActivityScores(students)
  assert.equal(scores.length, 1)
  assert.equal(scores[0].label, '💬 댓글·동료 평가')
  assert.equal(scores[0].avg, 4)
  const message = finaleMessage({ students })
  assert.match(message, /댓글·동료 평가/)
  commentKeys.forEach((key) => assert.ok(!message.includes(key)))
  assert.equal(JSON.stringify(students), before)
})
test('새 활동·오래된 키·알 수 없는 키도 한글 이름을 갖는다', () => {
  for (const key of ['phase3_legsec_abc_background', 'phase3_exesec_abc_decree', 'phase3_jud_script', 'phase3_jud_speecheval', 'debate_prep_abc', 'polls_group_p3-exe', 'unknown_function_name']) {
    assert.match(journeyActivityInfo(key).label, /[가-힣]/)
    assert.ok(!journeyActivityInfo(key).label.includes(key))
  }
  assert.equal(journeyActivityInfo('phase3_jud_script').label, '🎭 재판 역할 대본')
  assert.equal(journeyActivityInfo('polls_group_p3-exe').phase, 3)
})
test('기본·대통령실·맞춤 역할의 초안 이름과 알 수 없는 섹션을 읽을 수 있다', () => {
  assert.match(journeySectionLabel('legislative', 'background'), /목적.*정의/)
  assert.match(journeySectionLabel('executive', 'decree'), /시행 절차/)
  assert.match(journeySectionLabel('executive', 'evidence', {}, { president: true }), /공약.*지원/)
  const config = { roles: { legislative: [{ key: 'custom', assignedSection: 'custom_key', sectionLabel: '우리 반의 적용 범위' }] } }
  assert.equal(journeySectionLabel('legislative', 'custom_key', config), '우리 반의 적용 범위')
  assert.equal(journeySectionLabel('judicial', 'unknown_function'), '재판 활동 초안')
})
test('선택·평가 코드는 한글로, 학생이 작성한 원문은 그대로 표시한다', () => {
  assert.equal(journeyChoiceLabel({ option: 'pro' }), '찬성')
  assert.equal(journeyChoiceLabel('notGuilty'), '무죄')
  assert.equal(journeyChoiceLabel('opt_2'), '선택지 3')
  assert.equal(journeyChoiceLabel('-' + 'C'.repeat(19)), '선택한 항목')
  assert.equal(journeyChoiceLabel('환경 보호'), '환경 보호')
  assert.equal(journeyChoiceLabel('Climate action'), 'Climate action')
  assert.equal(journeyRatingLabel('unknown_field'), '평가 점수')
  assert.equal(journeyRatingLabel('constructor'), '평가 점수')
  assert.equal(journeySectionLabel('legislative', 'toString'), '법안 조항 초안')
  assert.equal(typeof journeyChoiceLabel('constructor'), 'string')
})
test('기존에 저장한 메시지의 댓글 참조도 정리하되 일반 문구를 보존한다', () => {
  const customMessage = `우리 반은 ${commentKeys[0]} 활동을 했습니다. Keep learning!`
  assert.equal(finaleMessage({ customMessage }), '우리 반은 💬 댓글·동료 평가 활동을 했습니다. Keep learning!')
})
test('타임라인·PDF의 제목·선택을 번역하면서 학생 본문은 보존한다', () => {
  const body = '근거를 비교했습니다. My opinion matters.'
  const records = buildJourneyRecords({ studentId: 's', students: { s: {} }, data: {
    branchDrafts: { 'exe-example': { sections: { decree: { authorStudentId: 's', content: body } } } },
    debateSessions: { d: { prepCards: { c: { studentId: 's', stance: 'pro', mainClaim: body } } } },
  } })
  assert.match(records.find((r) => r.type === 'draft').title, /시행 절차/)
  assert.equal(records.find((r) => r.type === 'draft').body, body)
  assert.match(records.find((r) => r.type === 'prep').body, /내 입장: 찬성/)
  assert.ok(records.find((r) => r.type === 'prep').body.includes(body))
})
