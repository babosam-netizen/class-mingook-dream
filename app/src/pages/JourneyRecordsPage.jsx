import { Link } from 'react-router-dom'
import RoomBar from '../components/shared/RoomBar'
import TeacherJourneyRecords from '../components/teacher/TeacherJourneyRecords'

export default function JourneyRecordsPage() {
  return <div className="min-h-screen bg-indigo-50">
    <RoomBar />
    <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
      <header className="flex justify-between gap-4 items-center">
        <h1 className="text-2xl font-black text-indigo-900">학습 기록 · PDF 보관함</h1>
        <Link to="/teacher" className="text-sm text-indigo-700 underline">교사실로</Link>
      </header>
      <TeacherJourneyRecords />
    </main>
  </div>
}
