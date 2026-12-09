import { buildJourneyDecisions } from '../../lib/class-journey-decisions'
import { useMemo, useState } from 'react'
import useGameStore from '../../store/gameStore'
import { buildJourneyRecords } from '../../lib/journey-records'
import { printJourneyRecords } from '../../lib/print-journey-records'
import JourneyRecordBook from './JourneyRecordBook'
import { journeyActivityScores } from '../../lib/finale-message'
import { publicationStudents } from '../../lib/publication-students'
import JourneyCeremony from './JourneyCeremony'

export default function StudentJourneyFinale({ archive, message, previewMode = false, previewStudentId = null }) {
  const myStudentId = useGameStore((s) => s.myStudentId)
  const studentId = previewMode ? previewStudentId : myStudentId
  const students = useGameStore((s) => s.students)
  const groups = useGameStore((s) => s.groups)
  const config = useGameStore((s) => s.config)
  const className = useGameStore((s) => s.roomData?.className)
  const roomData = useGameStore((s) => s.roomData)
  const coreIssue = useGameStore((s) => s.roomData?.coreIssue)
  const [error, setError] = useState('')
  const [printing, setPrinting] = useState(false)
  const records = useMemo(() => buildJourneyRecords({ data: archive.data, students, groups, config, studentId }), [archive.data, students, groups, config, studentId])
  const decisions = useMemo(() => buildJourneyDecisions({ data: archive.data, roomData, config, groups }), [archive.data, roomData, config, groups])
  const student = students?.[studentId]
  const report = { student, records, message, className, countryName: config?.countryName, coreIssue, decisions, highlights: journeyActivityScores(publicationStudents(students, config)) }
  const save = async () => {
    if (previewMode) return
    setError('')
    setPrinting(true)
    try { await printJourneyRecords([report], `민국이의 꿈_${student.number}번_${student.name || student.nickname}_나의 여정`) }
    catch (e) { setError(e.message) }
    finally { setPrinting(false) }
  }
  return <div className="rounded-3xl border border-indigo-100 bg-white p-4 sm:p-7 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600">나의 글과 투표 기록을 간직해 보세요.</p>
      <button type="button" onClick={save} disabled={previewMode || !archive.ready || !student || printing} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold disabled:opacity-40">
        {printing ? 'PDF 준비 중…' : '나의 여정 PDF 저장'}
      </button>
    </div>
    <p className="text-xs text-slate-500 mt-2">저장 창의 인쇄 대상에서 ‘PDF로 저장’을 선택하세요. 첨부 자료마다 원본 하이퍼링크와 QR코드가 함께 담깁니다.</p>
    {(archive.error || error) && <div role="alert" className="my-4 rounded-xl bg-red-50 p-4 text-sm text-red-800 whitespace-pre-wrap">
      {archive.error ? `학습 기록을 모두 불러오지 못했습니다.\n${archive.error}` : error}
      {archive.error && <button onClick={archive.retry} className="ml-3 underline">다시 불러오기</button>}
    </div>}
    {archive.ready ? student ? <JourneyRecordBook {...report} ceremony={<JourneyCeremony key={studentId} previewMode={previewMode} />} /> : <p role="status" className="py-8 text-slate-500">{previewMode ? '미리 볼 학생을 선택하면 개인 학습 기록이 표시됩니다.' : '학생 정보가 확인되면 나의 기록이 표시됩니다.'}</p>
      : !archive.error && <p role="status" className="py-8 text-slate-500">나의 학습 기록을 모으고 있습니다…</p>}
  </div>
}
