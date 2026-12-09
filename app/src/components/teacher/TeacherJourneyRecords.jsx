import { studentName, studentNumber, studentLabel } from '../../lib/student-identity'
import StudentIdentityNotice from './StudentIdentityNotice'
import { buildJourneyDecisions } from '../../lib/class-journey-decisions'
import { useMemo, useState } from 'react'
import useGameStore from '../../store/gameStore'
import { buildJourneyRecords, RECORD_TYPES } from '../../lib/journey-records'
import { useJourneyRecords } from '../../lib/use-journey-records'
import { printJourneyRecords } from '../../lib/print-journey-records'
import JourneyRecordBook from '../phase4/JourneyRecordBook'
import { finaleMessage, journeyActivityScores } from '../../lib/finale-message'
import PublicationExclusions from './PublicationExclusions'
import { publicationStudents } from '../../lib/publication-students'

export default function TeacherJourneyRecords() {
  const role = useGameStore((s) => s.role)
  const roomCode = useGameStore((s) => s.roomCode)
  if (role === 'teacher' && !roomCode) return <p role="status">학급에 입장한 뒤 학습 기록을 조회해 주세요.</p>
  return role === 'teacher' ? <RecordsPanel /> : <p role="alert">교사만 학급 전체 기록을 조회할 수 있습니다.</p>
}

function RecordsPanel() {
  const roomCode = useGameStore((s) => s.roomCode)
  const students = useGameStore((s) => s.students)
  const groups = useGameStore((s) => s.groups)
  const config = useGameStore((s) => s.config)
  const className = useGameStore((s) => s.roomData?.className)
  const roomData = useGameStore((s) => s.roomData)
  const coreIssue = useGameStore((s) => s.roomData?.coreIssue)
  const archive = useJourneyRecords(roomCode)
  const [selection, setSelection] = useState(null)
  const [type, setType] = useState('all')
  const [printing, setPrinting] = useState(false)
  const [error, setError] = useState('')
  const includedStudents = useMemo(() => publicationStudents(students, config), [students, config])
  const list = useMemo(() => Object.entries(includedStudents).sort(([aid, a], [bid, b]) => (studentNumber(a, aid) || 100) - (studentNumber(b, bid) || 100)), [includedStudents])
  // selection은 학급과 함께 묶어 다른 학급의 선택을 재사용하지 않는다.
  const selected = selection?.roomCode === roomCode ? selection.ids : null
  const isSelected = (id) => selected === null || selected.includes(id)
  const chosen = list.filter(([id]) => isSelected(id))
  const decisions = useMemo(() => buildJourneyDecisions({ data: archive.data, roomData, config, groups }), [archive.data, roomData, config, groups])
  const reports = useMemo(() => Object.fromEntries(list.map(([studentId, student]) => [studentId, {
    student: { ...student, number: studentNumber(student, studentId), name: studentName(student) || '이름 미등록' },
    records: buildJourneyRecords({ data: archive.data, students, groups, config, studentId }),
    message: finaleMessage({ customMessage: archive.data.finaleConfig?.customMessage, students: includedStudents, countryName: config?.countryName, className, coreIssue }),
    className, countryName: config?.countryName, coreIssue, decisions, highlights: journeyActivityScores(includedStudents), type,
  }])), [list, archive.data, students, includedStudents, groups, config, className, coreIssue, type, decisions])
  const visibleCount = chosen.reduce((n, [id]) => n + reports[id].records.filter((r) => type === 'all' || r.type === type).length, 0)
  const toggle = (id) => {
    const ids = chosen.map(([sid]) => sid)
    setSelection({ roomCode, ids: isSelected(id) ? ids.filter((sid) => sid !== id) : [...ids, id] })
  }
  const save = async (ids) => {
    setError('')
    setPrinting(true)
    try { await printJourneyRecords(ids.map((id) => reports[id]), `민국이의 꿈_${className || '학급'}_${type === 'all' ? '전체 학습 기록' : RECORD_TYPES[type]}`) }
    catch (e) { setError(e.message) }
    finally { setPrinting(false) }
  }
  return <div className="space-y-5">
    <StudentIdentityNotice />
    <PublicationExclusions />
    <section className="rounded-2xl bg-white border border-indigo-100 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-black text-lg text-indigo-900">학생별 · 글 항목별 학습 기록</h2>
          <p className="text-sm text-slate-600 mt-1">학생과 글 종류를 고르면 같은 범위로 조회하고 저장합니다.</p></div>
        <button onClick={() => save(chosen.map(([id]) => id))} disabled={!archive.ready || !chosen.length || !visibleCount || printing}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-white font-bold text-sm disabled:opacity-40">
          {printing ? 'PDF 준비 중…' : `선택 ${chosen.length}명 일괄 PDF 저장`}
        </button>
      </div>
      <label className="flex flex-wrap items-center gap-3 text-sm font-bold text-slate-700">글 항목
        <select aria-label="글 항목" value={type} onChange={(e) => setType(e.target.value)} className="border rounded-lg p-2 bg-white font-normal">
          <option value="all">전체 글과 투표 기록</option>
          {Object.entries(RECORD_TYPES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <span className="font-normal text-slate-500">{archive.ready ? `${visibleCount}개 기록` : '불러오는 중…'}</span>
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-slate-700 mb-2">게시·저장 대상 학생 선택 · {list.length}명</legend>
        <div className="flex gap-3 text-sm">
          <button onClick={() => setSelection(null)} className="text-indigo-700 underline">전체 선택</button>
          <button onClick={() => setSelection({ roomCode, ids: [] })} className="text-slate-600 underline">선택 해제</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {list.map(([id, student]) => <label key={id} className="flex items-center gap-2 text-sm rounded-lg border px-3 py-2 cursor-pointer min-w-0">
            <input type="checkbox" checked={isSelected(id)} onChange={() => toggle(id)} />
            <span className="break-all">{studentLabel(student, id)}</span>
          </label>)}
        </div>
      </fieldset>
      <p className="text-xs text-slate-500">한 PDF에 학생마다 새 페이지로 묶습니다. 저장 창에서 ‘PDF로 저장’을 선택하세요. 학생 원문과 모둠 공동 결과물을 구분하며, 첨부 자료는 원본 하이퍼링크와 QR코드로 보존합니다.</p>
    </section>
    {(archive.error || error) && <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800 text-sm whitespace-pre-wrap">
      {archive.error ? `일부 기록을 불러오지 못해 저장을 중단했습니다.\n${archive.error}` : error}
      {archive.error && <button onClick={archive.retry} className="ml-3 underline">다시 불러오기</button>}
    </div>}
    {!archive.ready && !archive.error && <p role="status">학급 학습 기록을 불러오는 중입니다…</p>}
    {archive.ready && (!list.length ? <p className="p-6 text-slate-500">게시·저장 대상 학생이 없습니다. 위의 제외 설정을 확인해 주세요.</p> : !chosen.length ? <p className="p-6 text-slate-500">조회할 학생을 선택해 주세요.</p> :
      chosen.map(([id, student]) => {
        const report = reports[id]
        const count = report.records.filter((r) => type === 'all' || r.type === type).length
        return <section key={id} className="rounded-2xl border bg-white p-4">
          <div className="flex justify-end mb-2"><button disabled={printing || !count} onClick={() => save([id])} className="text-sm text-indigo-700 underline disabled:opacity-40">이 학생 PDF 저장</button></div>
          <details open={chosen.length === 1 ? true : undefined}>
            <summary className="font-bold text-slate-800 cursor-pointer">{studentLabel(student, id)} · {count}개 기록 펼쳐 보기</summary>
            <JourneyRecordBook {...report} />
          </details>
        </section>
      }))}
  </div>
}
