import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { createPortal } from 'react-dom'

const COLORS = ['#f8d477', '#b5adff', '#ffaabb', '#7dddc0', '#fff2cb']

export default function JourneyCeremony({ previewMode = false }) {
  const [burst, setBurst] = useState(1)
  const [playing, setPlaying] = useState(!previewMode)
  useEffect(() => {
    const timer = setTimeout(() => setPlaying(false), 4800)
    return () => clearTimeout(timer)
  }, [burst])
  const replay = () => { setPlaying(true); setBurst((n) => n + 1) }
  return <div className="journey-ceremony">
    {!previewMode && playing && createPortal(<div key={burst} className="journey-confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => <span key={i} style={{
        left: `${(i * 37 + 11) % 100}%`, backgroundColor: COLORS[i % COLORS.length],
        '--confetti-delay': `${(i % 8) * 0.08}s`, '--confetti-duration': `${3.1 + (i % 5) * 0.2}s`,
        '--confetti-drift': `${(i % 2 ? 1 : -1) * (25 + (i % 6) * 15)}px`,
        '--confetti-turn': `${(i % 2 ? 1 : -1) * (280 + i * 23)}deg`,
        borderRadius: i % 3 === 0 ? '50%' : '2px',
      }} />)}
    </div>, document.body)}
    <button type="button" onClick={replay} disabled={previewMode} className="journey-celebrate-button"><Sparkles size={17} aria-hidden="true" />한 번 더 축하하기</button>
  </div>
}
