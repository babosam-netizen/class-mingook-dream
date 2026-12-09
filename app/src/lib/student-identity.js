const cleanName = (value) => typeof value === 'string' ? value.normalize('NFC').trim() : ''

export function studentName(student) {
  return cleanName(student?.name) || cleanName(student?.nickname)
}

export function studentNumber(student, studentId = '') {
  const value = student?.number
  if (value !== undefined && value !== null && value !== '') {
    const number = Number(value)
    return Number.isInteger(number) && number >= 1 && number <= 99 ? number : null
  }
  const match = /^student_(0*[1-9]\d?)$/.exec(studentId)
  return match ? Number(match[1]) : null
}

export function studentLabel(student, studentId = '') {
  const number = studentNumber(student, studentId)
  return `${number ? `${number}번` : '번호 미등록'} ${studentName(student) || '이름 미등록'}`
}

// 번호로 ID를 새로 조합하지 않고, 저장된 번호·이름이 일치하는 기존 ID를 유지한다.
// 이름 없는 자료는 본인임을 판단할 근거가 없으므로 자동 인수·병합하지 않는다.
export function resolveStudentIdentity(students = {}, number, name) {
  const n = Number(number)
  const inputName = cleanName(name)
  if (!Number.isInteger(n) || n < 1 || n > 99 || !inputName) throw new Error('INVALID_STUDENT_IDENTITY')
  const canonicalId = `student_${n}`
  const sameNumber = Object.entries(students || {}).filter(([id, student]) => studentNumber(student, id) === n)
  const registered = sameNumber.filter(([, student]) => studentName(student))
  const matching = registered.filter(([, student]) => studentName(student) === inputName)
  if (registered.length) {
    if (!matching.length) throw new Error('NAME_MISMATCH')
    if (matching.length !== registered.length) throw new Error('STUDENT_IDENTITY_CONFLICT')
    const selected = matching.find(([id]) => id === canonicalId) || (matching.length === 1 ? matching[0] : null)
    if (!selected) throw new Error('STUDENT_IDENTITY_CONFLICT')
    // 정상 번호와 충돌하는 기존 레코드를 덮어쓰지 않는다.
    if (students[canonicalId] && studentNumber(students[canonicalId], canonicalId) !== n) throw new Error('STUDENT_IDENTITY_CONFLICT')
    return { studentId: selected[0], student: selected[1], isNew: false }
  }
  if (sameNumber.length || students[canonicalId]) throw new Error('STUDENT_IDENTITY_INCOMPLETE')
  return { studentId: canonicalId, student: null, isNew: true }
}

export function studentIdentityIssues(students = {}) {
  const byNumber = new Map()
  const issues = []
  for (const [id, student] of Object.entries(students || {})) {
    const number = studentNumber(student, id)
    if (number) byNumber.set(number, [...(byNumber.get(number) || []), [id, student]])
    if (!studentName(student) || !studentNumber({ number: student?.number })) issues.push({ key: id, label: studentLabel(student, id), detail: !studentName(student) ? '이름이 저장되지 않은 기록입니다.' : '번호가 저장되지 않은 기록입니다.' })
  }
  for (const [number, records] of byNumber) if (records.length > 1) issues.push({
    key: `number-${number}`, label: `${number}번 기록 ${records.length}개`,
    detail: '같은 번호의 기록이 따로 저장되어 있습니다. 이름 없는 기록을 삭제하거나 다른 학생의 기록과 자동으로 합치지 않습니다.',
  })
  return issues
}
