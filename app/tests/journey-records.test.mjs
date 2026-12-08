import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJourneyRecords, latestReflection, reflectionText, safeRecordUrl } from '../src/lib/journey-records.js'
import { finaleMessage } from '../src/lib/finale-message.js'
import { data, students, groups, config } from './fixtures/journey-records.mjs'

const records = buildJourneyRecords({ data, students, groups, config, studentId: 's1' })
const get = (id) => records.find((r) => r.id === id)

test('학생 원문·답글·지지 선언의 모든 항목을 보존한다', () => {
  assert.match(get('essay/a').body, /모두에게 참여 기회/)
  assert.match(get('support/s').body, /투표에 참여하자/)
  assert.match(get('comment/c').body, /내가 쓴 답글/)
  assert.match(get('draft/exe1/purpose').body, /환경 교육: 3억/)
  assert.match(get('draft/jud-old/argument').body, /예전에 쓴 변론/)
  assert.match(get('note/exe1/s1').body, /예산 자료/)
  assert.match(get('final/exe1').body, /환경 교육을 실시/)
})
test('남의 개인 글·메모·비공개 글과 삭제된 글을 섞지 않는다', () => {
  const all = JSON.stringify(records)
  for (const phrase of ['다른 학생 원문', '다른 학생 메모', '다른 학생의 비공개 원문', '삭제 글 비밀']) assert.ok(!all.includes(phrase))
  assert.match(get('reflection/final').body, /마지막 정리글 원문/)
})
test('모둠 이동 경계에 맞는 공동 결과물과 여러 사건 판결을 모두 수집한다', () => {
  assert.ok(get('bill/b').shared)
  assert.equal(get('bill/wrong'), undefined)
  assert.ok(get('verdict/case1/v1'))
  assert.ok(get('verdict/case2/v2'))
  assert.ok(get('script/d/pro').shared)
})
test('현재·레거시 투표 형식, 옵션 라벨, 토론 전후 이유와 전체 현황', () => {
  assert.match(get('poll/phase1_poll1').body, /내 선택: 참여/)
  assert.match(get('poll/phase1_poll1').body, /관심 1표/)
  assert.match(get('poll/phase1_poll1').body, /모두의 목소리/)
  assert.match(get('poll/phase3_poll2').body, /내 선택: 확대/)
  assert.equal(get('poll/phase3_poll2').section, 'p3-exe')
  assert.match(get('core-vote').body, /내 선택: 환경/)
  assert.match(get('bill-vote/b').body, /찬성 1표 · 반대 1표/)
  assert.match(get('jury-vote/case1').body, /내 선택: 유죄/)
  assert.match(get('debate-vote/d/pre').body, /토론 전 이유/)
  assert.match(get('debate-vote/d/post').body, /생각이 바뀌었다/)
  assert.match(get('prep/d/c').body, /근거를 살핀다/)
})
test('불명확한 작성 시각을 만들지 않고 여정 순서와 마지막 정리글을 안정적으로 정한다', () => {
  assert.equal(get('poll-reason/phase2_missing').at, 0)
  assert.equal(latestReflection(records).id, 'reflection/final')
  assert.deepEqual(records, buildJourneyRecords({ data, students, groups, config, studentId: 's1' }))
  assert.ok(records.findIndex((r) => r.id === 'essay/a') < records.findIndex((r) => r.id === 'support/s'))
})
test('빈 학급·미확인 학생·구조화된 정리글·위험한 링크를 처리한다', () => {
  assert.deepEqual(buildJourneyRecords({ studentId: 'missing' }), [])
  assert.equal(latestReflection([]), null)
  assert.equal(reflectionText({ p1: { main: '중심문장', supportA: '근거' }, p3: { main: '마무리' } }), '중심문장\n\n근거\n\n마무리')
  assert.equal(safeRecordUrl('javascript:alert(1)'), '')
  assert.equal(safeRecordUrl('data:text/html,hello'), '')
  assert.equal(safeRecordUrl('https://example.com/a'), 'https://example.com/a')
})
test('학생·교사 출력에 같은 학급 마무리 메시지를 사용한다', () => {
  assert.equal(finaleMessage({ customMessage: data.finaleConfig.customMessage }), data.finaleConfig.customMessage)
  assert.match(finaleMessage({ students, className: '시험 학급', countryName: config.countryName }), /주장하는 글/)
})
