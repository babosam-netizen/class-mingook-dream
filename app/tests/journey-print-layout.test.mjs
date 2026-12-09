import test from 'node:test'
import assert from 'node:assert/strict'
import { journeyPrintLabels, journeyPrintPageCss, journeyPageName } from '../src/lib/journey-print-layout.js'

test('나라 이름과 성장기록을 머릿글에, 학생 번호·이름을 바닥글에 넣는다', () => {
  assert.deepEqual(journeyPrintLabels({ countryName: '함께민국', className: '6학년 9반', student: { number: 1, name: '김시민', nickname: '별명' } }), {
    header: '함께민국 · 나의 민주시민 성장기록', footer: '1번 김시민',
  })
})
test('나라 이름이 없거나 공백이면 반 이름을 사용한다', () => {
  assert.equal(journeyPrintLabels({ countryName: ' \n ', className: '6학년 9반' }).header, '6학년 9반 · 나의 민주시민 성장기록')
  assert.equal(journeyPrintLabels().header, '학급 · 나의 민주시민 성장기록')
})
test('예전 번호와 별명·기본정보 누락 표시도 같은 학생 표시 기준을 따른다', () => {
  assert.equal(journeyPrintLabels({ studentId: 'student_01', student: { nickname: '김시민' } }).footer, '1번 김시민')
  assert.equal(journeyPrintLabels({ studentId: 'student_1', student: {} }).footer, '1번 이름 미등록')
})
test('일괄 저장의 학생별 페이지 이름을 분리하고 학생 문구를 CSS 문자열로 안전하게 넣는다', () => {
  const css = journeyPrintPageCss([
    { countryName: '우리 "나라"\\의 이름', student: { number: 1, name: '김시민' } },
    { className: '다른 반', student: { number: 2, nickname: '이시민' } },
  ])
  assert.equal(journeyPageName(0), 'journey-report-1')
  assert.ok(css.includes('@page journey-report-1'))
  assert.ok(css.includes('@page journey-report-2'))
  assert.ok(css.includes('우리 \\"나라\\"\\\\의 이름'))
  assert.ok(css.includes('content: "1번 김시민"'))
  assert.ok(css.includes('content: "2번 이시민"'))
  assert.ok(!css.includes('about:blank'))
})
