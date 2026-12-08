import test from 'node:test'
import assert from 'node:assert/strict'
import { isPublicationExcluded, publicationStudents } from '../src/lib/publication-students.js'
import { getReflectionGalleryEntries } from '../src/lib/reflection-gallery.js'

const students = { real: { number: 1 }, trial: { number: 99 } }
const config = { publicationExcludedStudentIds: { trial: true } }
const reflections = {
  real: { authorStudentId: 'real', status: 'approved', createdAt: 2 },
  trial: { authorStudentId: 'trial', status: 'approved', createdAt: 3 },
  private: { authorStudentId: 'other', status: 'approved', isPrivate: true, createdAt: 1 },
  pending: { authorStudentId: 'other', status: 'pending', createdAt: 1 },
}

test('테스트 학생을 게시·저장 명단에서 제외하면서 원본은 보존한다', () => {
  const original = JSON.stringify({ students, config })
  assert.deepEqual(Object.keys(publicationStudents(students, config)), ['real'])
  assert.equal(isPublicationExcluded(config, 'trial'), true)
  assert.equal(JSON.stringify({ students, config }), original)
})
test('설정이 없으면 전원 포함, 제외 해제 시 다시 포함한다', () => {
  assert.deepEqual(Object.keys(publicationStudents(students)), ['real', 'trial'])
  assert.deepEqual(Object.keys(publicationStudents(students, { publicationExcludedStudentIds: { trial: false } })), ['real', 'trial'])
  assert.deepEqual(publicationStudents({}, config), {})
})
test('전원 제외와 다른 학급 명단에서도 선택 범위를 정확히 유지한다', () => {
  assert.deepEqual(publicationStudents(students, { publicationExcludedStudentIds: { real: true, trial: true } }), {})
  assert.deepEqual(Object.keys(publicationStudents({ newStudent: {} }, config)), ['newStudent'])
})
test('정리글·카드뉴스 공통 게시 목록에서 교사·학생·본인 모두 제외 기준을 적용한다', () => {
  for (const options of [{}, { isTeacher: true }, { myStudentId: 'trial' }]) {
    const visible = getReflectionGalleryEntries(reflections, { ...options, excludedStudentIds: config.publicationExcludedStudentIds })
    assert.ok(!visible.some((r) => r.authorStudentId === 'trial'))
  }
  assert.ok(reflections.trial)
})
test('제외 해제 후 승인·비공개 보호와 게시 정렬은 유지한다', () => {
  assert.deepEqual(getReflectionGalleryEntries(reflections).map((r) => r.id), ['trial', 'real'])
  assert.deepEqual(getReflectionGalleryEntries(reflections, { excludedStudentIds: config.publicationExcludedStudentIds }).map((r) => r.id), ['real'])
  assert.equal(getReflectionGalleryEntries(reflections, { isTeacher: true, excludedStudentIds: config.publicationExcludedStudentIds }).length, 3)
})
