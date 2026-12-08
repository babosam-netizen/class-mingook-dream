import { Award, Quote, Sparkles } from 'lucide-react'
import './journey-records.css'

export default function JourneyClosingMessage({ message, studentName, countryName, action, children }) {
  return <section className="journey-closing-message" aria-label="마무리 메시지">
    <div className="journey-closing-orbit journey-closing-orbit-one" aria-hidden="true" />
    <div className="journey-closing-orbit journey-closing-orbit-two" aria-hidden="true" />
    {action && <div className="journey-closing-action">{action}</div>}
    <div className="journey-closing-content">
      <p className="journey-closing-eyebrow"><Sparkles size={15} aria-hidden="true" /> 민국이의 꿈 · 시민 참여 기념장</p>
      <div className="journey-closing-medal" aria-hidden="true"><Award size={42} strokeWidth={1.4} /></div>
      <p className="journey-closing-country">{countryName || '우리 반'}의 여정을 마치며</p>
      <h3>함께 만든 나라,<br />함께 자란 우리</h3>
      <p className="journey-closing-dedication">{studentName ? `${studentName}의 목소리와 한 표가` : '여러분의 목소리와 한 표가'}<br />우리의 민주주의를 만들었습니다.</p>
      {children}
      <ol className="journey-closing-milestones" aria-label="함께 걸어온 네 여정">
        {['목소리를 내고', '한 표를 보태고', '함께 결정하고', '나를 돌아보고'].map((label, i) => <li key={label}><span>{String(i + 1).padStart(2, '0')}</span>{label}</li>)}
      </ol>
      <div className="journey-closing-letter">
        <Quote size={24} aria-hidden="true" />
        <h4>마무리 메시지</h4>
        <p>{message || '함께 고민하고 참여하며 더 나은 나라를 만들어 온 여러분의 여정을 응원합니다.'}</p>
      </div>
      <p className="journey-closing-signoff">오늘의 경험이 내일의 용기가 되기를.</p>
    </div>
  </section>
}
