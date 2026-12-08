import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import useGameStore from '../store/gameStore'
import { subscribe } from '../lib/rtdb-helpers'
import { formatCanvaEmbedUrl, formatCanvaViewUrl } from '../lib/canva-embed'
import { getReflectionGalleryEntries } from '../lib/reflection-gallery'

export default function ReflectionCardNewsPage() {
  const [params, setParams] = useSearchParams()
  const roomCode = useGameStore((s) => s.roomCode)
  const role = useGameStore((s) => s.role)
  const myStudentId = useGameStore((s) => s.myStudentId)
  const [snapshot, setSnapshot] = useState({ roomCode: null, data: {}, error: '' })
  const [exclusions, setExclusions] = useState({ roomCode: null, ids: {}, error: '' })
  const canRead = !!roomCode && params.get('room') === roomCode
    && (role === 'teacher' || (role === 'student' && !!myStudentId))
  const sort = params.get('sort') === 'empathy' ? 'empathy' : 'recent'

  useEffect(() => {
    if (!canRead) return
    const unsubs = [subscribe(roomCode, 'reflections',
      (data) => setSnapshot({ roomCode, data: data || {}, error: '' }),
      (error) => setSnapshot({ roomCode, data: {}, error: `카드뉴스를 불러오지 못했습니다: ${error.message}` })),
    subscribe(roomCode, 'config/publicationExcludedStudentIds',
      (ids) => setExclusions({ roomCode, ids: ids || {}, error: '' }),
      (error) => setExclusions({ roomCode, ids: {}, error: `게시 제외 설정을 불러오지 못했습니다: ${error.message}` })),
    ]
    return () => unsubs.forEach((unsubscribe) => unsubscribe?.())
  }, [roomCode, canRead])

  const cards = useMemo(() => {
    if (!canRead || snapshot.roomCode !== roomCode || exclusions.roomCode !== roomCode || snapshot.error || exclusions.error) return []
    return getReflectionGalleryEntries(snapshot.data, { isTeacher: role === 'teacher', myStudentId, sort, excludedStudentIds: exclusions.ids })
      .filter((reflection) => formatCanvaViewUrl(reflection.canvaUrl))
  }, [snapshot, exclusions, roomCode, role, myStudentId, sort, canRead])
  const index = Math.max(0, cards.findIndex((reflection) => reflection.id === params.get('reflectionId')))
  const current = cards[index]
  const author = current ? `${current.authorNumber}번 ${current.authorNickname || ''}`.trim() : ''

  useEffect(() => {
    document.title = author ? `${author} 카드뉴스 - 민국이의 꿈` : '카드뉴스 - 민국이의 꿈'
  }, [author])

  const navigate = (offset) => {
    const next = cards[index + offset]
    if (!next) return
    const nextParams = new URLSearchParams(params)
    nextParams.set('reflectionId', next.id)
    setParams(nextParams, { replace: true })
  }

  const message = !canRead ? '정리글벽에서 카드뉴스를 다시 열어 주세요.'
    : snapshot.error || exclusions.error || (snapshot.roomCode !== roomCode || exclusions.roomCode !== roomCode ? '카드뉴스를 불러오는 중입니다.'
      : !current ? '볼 수 있는 카드뉴스가 없습니다.' : '')

  return (
    <div className="flex h-dvh flex-col bg-zinc-100 text-zinc-900">
      <header className="flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-base font-bold">카드뉴스</h1>
          <p className="text-sm text-zinc-600 wrap-anywhere">{author}</p>
        </div>
        <nav aria-label="카드뉴스 이동" className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => navigate(-1)} disabled={!current || index === 0}
            title="이전 사람 카드뉴스" aria-label="이전 사람 카드뉴스"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-30">
            <ChevronLeft size={22} />
          </button>
          <span className="w-16 text-center text-sm tabular-nums">{current ? index + 1 : 0} / {cards.length}</span>
          <button type="button" onClick={() => navigate(1)} disabled={!current || index === cards.length - 1}
            title="다음 사람 카드뉴스" aria-label="다음 사람 카드뉴스"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-30">
            <ChevronRight size={22} />
          </button>
        </nav>
        {current && (
          <a href={formatCanvaViewUrl(current.canvaUrl)} target="_blank" rel="noopener noreferrer"
            title="Canva에서 보기" aria-label="Canva에서 보기"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 hover:bg-zinc-100">
            <ExternalLink size={18} />
          </a>
        )}
      </header>
      <main className="relative min-h-0 flex-1">
        {message ? (
          <p role={snapshot.error || exclusions.error ? 'alert' : 'status'} className="p-6 text-center text-sm text-zinc-600">{message}</p>
        ) : (
          <iframe key={current.id} src={formatCanvaEmbedUrl(formatCanvaViewUrl(current.canvaUrl))} title={`${author} 카드뉴스`}
            allowFullScreen className="absolute inset-0 h-full w-full border-0" />
        )}
      </main>
    </div>
  )
}
