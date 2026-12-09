import useGameStore from '../../store/gameStore'
import { studentIdentityIssues } from '../../lib/student-identity'

export default function StudentIdentityNotice() {
  const role = useGameStore((s) => s.role)
  const students = useGameStore((s) => s.students)
  const issues = studentIdentityIssues(students)
  if (role !== 'teacher' || !issues.length) return null
  return <details className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
    <summary className="font-bold cursor-pointer">학생 기본정보 확인 · {issues.length}개 항목</summary>
    <p className="mt-3">번호·이름이 빠졌거나 같은 번호로 나뉜 기록이 있습니다. 원본 글과 투표는 그대로 보존합니다.</p>
    <ul className="mt-2 space-y-2">{issues.map((issue) => <li key={issue.key}><strong>{issue.label}</strong> · {issue.detail}</li>)}</ul>
    <p className="mt-3 text-xs text-amber-800">학생은 등록된 번호와 이름으로 기존 기록에 입장합니다. 이름을 확인할 수 없는 기록만 있다면 교사에게 기본정보 확인을 요청하도록 안내합니다.</p>
  </details>
}
