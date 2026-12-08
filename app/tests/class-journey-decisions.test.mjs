import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJourneyDecisions } from '../src/lib/class-journey-decisions.js'

const text = (decision) => decision?.rows.map((r) => `${r.label}: ${r.text}`).join('\n') || ''
const candidates = { a: { leaderNickname: '가람' }, b: { leaderNickname: '나래' } }
const votes = { s1: { candidateGroupId: 'a' }, s2: { candidateGroupId: 'b' } }

test('선정된 과제만 보여 주며 없는 결과를 만들지 않는다', () => {
  assert.deepEqual(buildJourneyDecisions({ roomData: null, config: null, groups: null }), {})
  assert.match(text(buildJourneyDecisions({ roomData: { coreIssue: '급식 쓰레기 줄이기' } }).p1), /급식 쓰레기 줄이기/)
  assert.equal(buildJourneyDecisions({ data: { polls: { p: { title: '유력한 과제' } } } }).p1, undefined)
})
test('진행 중 선거는 당선자를 발표하지 않고 동률은 임의로 결정하지 않는다', () => {
  const data = { candidates, electionVotes: votes }
  assert.match(text(buildJourneyDecisions({ data, groups: { a: { rank: 1 } }, roomData: { electionStatus: 'voting' } }).p2), /확정되지/)
  const tied = text(buildJourneyDecisions({ data, roomData: { electionStatus: 'ended' } }).p2)
  assert.match(tied, /동률/)
  assert.doesNotMatch(tied, /가람 당선|나래 당선/)
  const official = text(buildJourneyDecisions({ data, roomData: { electionStatus: 'ended' }, groups: { b: { rank: 1 } } }).p2)
  assert.match(official, /가람 · 나래/)
  assert.match(official, /나래 당선 · 1표/)
})
test('종료된 선거의 유일 최다 득표를 표시하며 게시 제외로 역사적 투표를 지우지 않는다', () => {
  const data = { candidates, electionVotes: { ...votes, test: { candidateGroupId: 'a' } } }
  const result = buildJourneyDecisions({ data, roomData: { electionStatus: 'ended' }, config: { publicationExcludedStudentIds: { test: true } } })
  assert.match(text(result.p2), /가람 당선 · 2표/)
})
test('가결·부결·심의 중인 법안을 구분하고 이름을 보여 준다', () => {
  const data = { bills: { a: { title: '급식법', status: 'passed' }, b: { title: '공원법', status: 'rejected' }, c: { title: '재활용법', status: 'tabled' } } }
  const result = text(buildJourneyDecisions({ data })['p3-leg'])
  assert.match(result, /가결 1개 · 부결 1개 · 심의 중 1개/)
  assert.match(result, /가결된 법: 급식법/)
  assert.match(result, /심의 중인 법안: 재활용법/)
})
test('최종 승인된 시행령·예산만 확정으로 담고 0원 예산을 보존한다', () => {
  const data = {
    bills: { law: { title: '급식법', status: 'passed' } },
    policies: {
      a: { ministryName: '환경부', status: 'final', policyFields: { linkedBillId: 'law', ordinance: '음식물 쓰레기를 매일 측정한다.' }, finalBudget: 0, requestedBudget: 90, budgetItems: [{ title: '기존 저울 활용', amount: 0 }] },
      b: { status: 'adjusted', requestedBudget: 100 },
      c: { status: 'submitted', requestedBudget: 200 },
    },
  }
  const result = text(buildJourneyDecisions({ data })['p3-exe'])
  assert.match(result, /최종 승인 1건 · 승인 전 2건 · 확정 예산 합계 0억 원/)
  assert.match(result, /근거 법: 급식법.*음식물 쓰레기.*확정 예산: 0억 원.*기존 저울 활용/)
  assert.doesNotMatch(result, /90억|100억|200억/)
})
test('잠긴 부처 초안은 승인으로 오인하지 않으며 승인된 예산 누락은 기록 없음으로 표시한다', () => {
  const draft = { finalDoc: { status: 'locked', content: { requestedBudget: 25 } } }
  assert.equal(buildJourneyDecisions({ data: { branchDrafts: { a: draft } } })['p3-exe'], undefined)
  const result = text(buildJourneyDecisions({ data: { policies: { a: { status: 'final', requestedBudget: 2.5 }, b: { status: 'final' } } } })['p3-exe'])
  assert.match(result, /금액이 기록된 확정 예산 합계 2.5억 원/)
  assert.match(result, /금액 기록 없음/)
})
test('재판 내용·적용 법과 모둠별 최신 판결을 묶으며 판결 초안을 제외한다', () => {
  const data = { verdicts: { case: {
    old: { judgeGroupId: 'a', decision: 'guilty', createdAt: 1, sentence: '옛 판결' },
    latest: { judgeGroupId: 'a', decision: 'notGuilty', createdAt: 3, templateData: { order: '증거 부족으로 무죄' } },
    other: { judgeGroupId: 'b', decision: 'guilty', createdAt: 2, sentence: '벌금 10만 원' },
    draft: { kind: 'draft', judgeGroupId: 'b', decision: 'notGuilty', createdAt: 4 },
  } } }
  const config = { branchConfig: { judicial: { workMode: 'verdict', activeCaseId: 'custom:case', activeCase: { id: 'case', title: '쓰레기 무단 투기 사건', summary: '공원에 쓰레기를 버렸다는 혐의', charges: [{ law: '급식법 제3조' }] } } } }
  const before = JSON.stringify(data)
  const result = text(buildJourneyDecisions({ data, config, groups: { a: { name: '1모둠' }, b: { name: '2모둠' } } })['p3-jud'])
  assert.match(result, /재판 내용: 쓰레기 무단 투기 사건 · 공원/)
  assert.match(result, /적용 법: 급식법 제3조/)
  assert.match(result, /모둠별 판결: 1모둠 · 무죄 · 증거 부족/)
  assert.match(result, /모둠별 판결: 2모둠 · 유죄 · 벌금/)
  assert.doesNotMatch(result, /옛 판결|판결 결과:/)
  assert.equal((result.match(/재판 내용:/g) || []).length, 1)
  assert.equal(JSON.stringify(data), before)
})
test('판사 역할 판결 및 판결 전 상태를 구분하고 사건 번호를 화면 제목으로 노출하지 않는다', () => {
  const config = { branchConfig: { judicial: { workMode: 'role', activeCaseId: 'private_key_123' } } }
  const pending = text(buildJourneyDecisions({ config })['p3-jud'])
  assert.match(pending, /아직 저장된 판결 결과가 없어요/)
  assert.doesNotMatch(pending, /private_key_123/)
  const data = { verdicts: { private_key_123: { v: { decision: 'guilty', sentence: '벌금 5만 원', judgeGroupId: 'a' } } } }
  assert.match(text(buildJourneyDecisions({ data, config })['p3-jud']), /판결 결과: 유죄 · 벌금 5만 원/)
})

test('승인된 정책의 실제 부처 초안 경로에서 시행령·예산을 보완한다', () => {
  const data = { policies: { ministry: { status: 'final', branchUnitId: 'exe-unit' } }, branchDrafts: {
    'exe-unit': { finalDoc: { status: 'locked', content: { policyFields: { linkedBillTitle: '환경법', ordinance: '분리배출을 실시한다.' }, budgetItems: [{ title: '분리배출함', amount: 1.5 }] } } },
  } }
  const result = text(buildJourneyDecisions({ data })['p3-exe'])
  assert.match(result, /근거 법: 환경법.*시행령: 분리배출을 실시한다.*확정 예산: 1.5억 원/)
  assert.match(result, /확정 예산 합계 1.5억 원/)
})
