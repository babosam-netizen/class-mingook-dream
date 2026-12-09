import JourneyAttachments from './JourneyAttachments'
import JourneyDecisionSummary from './JourneyDecisionSummary'
import { JOURNEY_SECTIONS, RECORD_TYPES, latestReflection, recordDate } from '../../lib/journey-records'
import './journey-records.css'
import JourneyClosingMessage from './JourneyClosingMessage'

const STATUS_LABEL = { writing: '작성 중', pending: '검토 대기', approved: '승인 완료', rejected: '수정 요청' }

function RecordNote({ record, final = false, color, printMode }) {
  return (
    <article className={`journey-note${final ? ' journey-final-writing' : ''}`} style={{ backgroundColor: color || '#fff8d5' }}>
      <div className="journey-note-meta">
        <span>{RECORD_TYPES[record.type]}{record.shared ? ' · 모둠 공동 결과물' : ' · 내가 남긴 기록'}</span>
        <time>{recordDate(record.at)}</time>
      </div>
      <h4>{record.title}</h4>
      {record.status && <p className="journey-note-status">{STATUS_LABEL[record.status] || '저장된 글'}</p>}
      <p className="journey-note-body">{record.body || (record.attachments?.length || record.url ? '이 활동에서 남긴 첨부 자료입니다.' : '작성한 본문이 없습니다.')}</p>
      <JourneyAttachments record={record} printMode={printMode} />
    </article>
  )
}

export default function JourneyRecordBook({ student, records, message, className, countryName, highlights = [], decisions = {}, type = 'all', ceremony, printMode = false }) {
  const last = latestReflection(records)
  const visible = type === 'all' ? records : records.filter((r) => r.type === type)
  const timeline = visible.filter((r) => r.id !== last?.id)
  const showLast = type === 'all' || type === 'reflection'
  return (
    <div className="journey-record-book">
      <header className="journey-book-heading">
        <p>민국이의 꿈 · 나의 민주 시민 성장 기록</p>
        <h2>{student?.number ? `${student.number}번 ` : ''}{student?.name || student?.nickname || '학생'}의 여정</h2>
        <p>{[countryName, className].filter(Boolean).join(' · ')}{type !== 'all' ? ` · ${RECORD_TYPES[type]}` : ''}</p>
      </header>
      <JourneyClosingMessage message={message} studentName={student?.name || student?.nickname} countryName={countryName}>{ceremony}</JourneyClosingMessage>
      {showLast && <section className="journey-last-section">
        <h3>나의 마지막 정리글</h3>
        {last ? <RecordNote record={last} printMode={printMode} final color="#fcf0f7" /> : <p className="journey-empty">아직 저장한 정리글이 없습니다.</p>}
      </section>}
      <section className="journey-timeline">
        <h3>기록이 붙은 나의 여정 타임라인</h3>
        <p className="journey-book-hint">여정 순서대로, 각 여정 안에서는 작성 시각 순서로 모았어요. 저장된 원문을 보여 줍니다.</p>
        {JOURNEY_SECTIONS.map((section) => {
          const notes = timeline.filter((r) => r.section === section.id)
          const phase = Number(section.id[1])
          const summary = highlights.filter((a) => a.phase === phase && (phase !== 3 ||
            ({ 'p3-leg': ['phase3_bill'], 'p3-exe': ['phase3_executive'], 'p3-jud': ['phase3_judicial', 'phase3_article'] }[section.id] || []).includes(a.key))).slice(0, 2)
          if (type !== 'all' && !notes.length) return null
          return <section key={section.id} className="journey-record-section">
            <h4 className="journey-section-heading">{section.label} <span>{notes.length}개 기록</span></h4>
            {type === 'all' && summary.length > 0 && <p className="journey-book-hint journey-class-highlights">우리 반 하이라이트 · {summary.map((a) => `${a.label} ★${a.avg.toFixed(1)}`).join(' · ')}</p>}
            {notes.length ? <div className="journey-notes">{notes.map((record) => <RecordNote key={record.id} record={record} printMode={printMode} color={section.color} />)}</div>
              : <p className="journey-empty">이 여정에 남긴 기록이 없습니다.</p>}
            {type === 'all' && <JourneyDecisionSummary decision={decisions[section.id]} />}
          </section>
        })}
        {type !== 'all' && !visible.length && <p className="journey-empty">선택한 글 항목에 해당하는 기록이 없습니다.</p>}
      </section>
    </div>
  )
}
