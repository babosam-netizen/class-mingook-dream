import { studentLabel, studentNumber } from '../../lib/student-identity'
import { useMemo, useState } from 'react'
import useGameStore from '../../store/gameStore'
import { updateAt } from '../../lib/rtdb-helpers'
import { isPublicationExcluded } from '../../lib/publication-students'

export default function PublicationExclusions() {
  const role = useGameStore((s) => s.role)
  const roomCode = useGameStore((s) => s.roomCode)
  const students = useGameStore((s) => s.students)
  const config = useGameStore((s) => s.config)
  const [pending, setPending] = useState(null)
  const [notice, setNotice] = useState(null)
  const list = useMemo(() => Object.entries(students || {}).sort(([aid, a], [bid, b]) => (studentNumber(a, aid) || 100) - (studentNumber(b, bid) || 100)), [students])
  const excludedCount = list.filter(([id]) => isPublicationExcluded(config, id)).length
  if (role !== 'teacher' || !roomCode) return null
  const saving = pending?.roomCode === roomCode
  const change = async (studentId, excluded) => {
    const request = { roomCode, studentId }
    setPending(request)
    setNotice(null)
    try {
      // 교사 전용 config 경로에 해당 학생 한 명의 설정만 기록한다.
      await updateAt(roomCode, 'config/publicationExcludedStudentIds', { [studentId]: excluded ? true : null })
      setNotice({ roomCode, message: excluded ? '게시·저장 대상에서 제외했습니다.' : '게시·저장 대상에 다시 포함했습니다.' })
    } catch (error) {
      setNotice({ roomCode, error: true, message: `제외 설정을 저장하지 못했습니다. 다시 시도해 주세요. ${error.message}` })
    } finally { setPending((current) => current === request ? null : current) }
  }
  return <details className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
    <summary className="font-bold text-amber-950 cursor-pointer">게시·저장 제외 학생 관리 · {excludedCount}명 제외</summary>
    <p className="text-sm text-amber-900 mt-3">테스트용 학생을 체크하면 게시·일괄 PDF 대상에서 빠집니다. 체크를 해제하면 다시 포함됩니다. 설정은 학급에 저장됩니다.</p>
    <p className="text-xs text-amber-800 mt-1">학생과 작성한 원본 자료는 삭제하지 않습니다.</p>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mt-3">
      {list.map(([id, student]) => <label key={id} className={`flex items-center gap-2 text-sm rounded-lg border px-3 py-2 min-w-0 ${isPublicationExcluded(config, id) ? 'border-amber-400 bg-amber-100' : 'border-amber-200 bg-white'}`}>
        <input type="checkbox" aria-label={`${studentLabel(student, id)} 게시·저장 제외`}
          checked={isPublicationExcluded(config, id)} disabled={saving} onChange={(e) => change(id, e.target.checked)} />
        <span className="break-all">{studentLabel(student, id)}{isPublicationExcluded(config, id) ? ' · 제외' : ''}</span>
      </label>)}
    </div>
    {!list.length && <p className="text-sm text-amber-800 mt-2">등록된 학생이 없습니다.</p>}
    {saving && <p role="status" className="text-sm text-amber-900 mt-2">제외 설정 저장 중…</p>}
    {notice?.roomCode === roomCode && <p role={notice.error ? 'alert' : 'status'} className={`text-sm mt-2 ${notice.error ? 'text-red-800' : 'text-amber-900'}`}>{notice.message}</p>}
  </details>
}
