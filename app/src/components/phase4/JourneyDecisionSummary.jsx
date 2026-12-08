import './journey-decision-summary.css'

export default function JourneyDecisionSummary({ decision }) {
  if (!decision?.rows?.length) return null
  return <aside className="journey-decision-summary" aria-label="이 여정의 결정과 다음 여정">
    <h5>이 여정을 마치며 · 우리가 결정한 것</h5>
    <dl>{decision.rows.map((row, i) => <div key={i}><dt>{row.label}</dt><dd>{row.text}</dd></div>)}</dl>
    <p className="journey-decision-next">→ {decision.next}</p>
  </aside>
}
