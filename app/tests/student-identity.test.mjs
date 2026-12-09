import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveStudentIdentity, studentName, studentNumber, studentLabel, studentIdentityIssues } from '../src/lib/student-identity.js'
import { computeStudentStats } from '../src/lib/student-stats.js'

const original = { student_01: { number: 1, nickname: '김시민', journeyRatings: { essay: 5 }, joinedAt: 12 }, student_1: { groupId: ['wealth'], isOnline: false } }

test('앞에 0이 있는 원래 학생 ID로 입장하며 이름 없는 별도 기록을 덮어쓰지 않는다', () => {
  const before = JSON.stringify(original)
  const identity = resolveStudentIdentity(original, 1, '김시민')
  assert.equal(identity.studentId, 'student_01')
  assert.equal(identity.isNew, false)
  assert.equal(identity.student.joinedAt, 12)
  assert.equal(JSON.stringify(original), before)
})
test('다른 이름은 앞에 0이 있는 기존 기록에도 입장할 수 없다', () => {
  assert.throws(() => resolveStudentIdentity(original, 1, '다른학생'), /NAME_MISMATCH/)
})
test('이름 없는 자료만 있는 번호는 신규 가입이나 이름 불일치로 처리하지 않는다', () => {
  assert.throws(() => resolveStudentIdentity({ student_1: original.student_1 }, 1, '김시민'), /STUDENT_IDENTITY_INCOMPLETE/)
  assert.throws(() => resolveStudentIdentity({ student_01: { number: 1 } }, 1, '김시민'), /STUDENT_IDENTITY_INCOMPLETE/)
})
test('이름·번호가 충돌하는 자료는 자동 병합하거나 다른 학생으로 바꾸지 않는다', () => {
  assert.throws(() => resolveStudentIdentity({ ...original, student_1: { number: 1, nickname: '다른학생' } }, 1, '김시민'), /STUDENT_IDENTITY_CONFLICT/)
  assert.throws(() => resolveStudentIdentity({ ...original, student_1: { number: 2 } }, 1, '김시민'), /STUDENT_IDENTITY_CONFLICT/)
  assert.throws(() => resolveStudentIdentity({ a: { number: 1, nickname: '김시민' }, b: { number: 1, nickname: '김시민' } }, 1, '김시민'), /STUDENT_IDENTITY_CONFLICT/)
})
test('이미 사용하던 정상 ID는 유지하며 진짜 새 번호만 새로 등록한다', () => {
  const students = { student_01: { number: 1, nickname: '김시민' }, student_1: { number: 1, nickname: '김시민' } }
  assert.equal(resolveStudentIdentity(students, 1, '김시민').studentId, 'student_1')
  assert.deepEqual(resolveStudentIdentity(original, 2, '이시민'), { studentId: 'student_2', student: null, isNew: true })
})
test('한글 조합 방식·앞뒤 공백만 정리하고 다른 이름이나 내부 공백은 합치지 않는다', () => {
  assert.equal(resolveStudentIdentity(original, 1, ' 김시민 '.normalize('NFD')).studentId, 'student_01')
  assert.throws(() => resolveStudentIdentity(original, 1, '김 시민'), /NAME_MISMATCH/)
  assert.equal(studentName({ name: ' 김시민 ', nickname: '자동별명' }), '김시민')
})
test('번호 누락은 저장 ID에서 표시용으로 읽고 이름 없는 자료·중복을 교사에게 알린다', () => {
  assert.equal(studentNumber(original.student_1, 'student_1'), 1)
  assert.equal(studentNumber({}, 'student_01'), 1)
  assert.equal(studentNumber({}, 'unknown'), null)
  assert.equal(studentLabel(original.student_1, 'student_1'), '1번 이름 미등록')
  const issues = studentIdentityIssues(original)
  assert.equal(issues.length, 2)
  assert.match(issues[0].label, /1번 이름 미등록/)
  assert.match(issues[1].label, /1번 기록 2개/)
})
test('이름 없는 학생의 정리글을 숨기거나 다른 학생에게 합산하지 않는다', () => {
  const stats = computeStudentStats({ students: original, reflections: { essay: { authorStudentId: 'student_1', finalEssay: '보존할 글', status: 'approved' } } })
  assert.equal(stats.student_1.number, 1)
  assert.equal(stats.student_1.nickname, '이름 미등록')
  assert.ok(stats.student_1.reflection)
  assert.equal(stats.student_01.reflection, null)
})
test('번호와 이름의 빈 값·범위를 검증한다', () => {
  for (const number of [0, -1, 100, 1.5, '1x']) assert.throws(() => resolveStudentIdentity({}, number, '김시민'), /INVALID_STUDENT_IDENTITY/)
  assert.throws(() => resolveStudentIdentity({}, 1, ' '), /INVALID_STUDENT_IDENTITY/)
})
