import { useEffect, useState } from 'react'
import { subscribe } from './rtdb-helpers'
import { JOURNEY_SOURCES } from './journey-records'

const EMPTY = Object.freeze({})

export function useJourneyRecords(roomCode) {
  const [attempt, setAttempt] = useState(0)
  const [snapshot, setSnapshot] = useState(null)
  const key = `${roomCode}:${attempt}`
  useEffect(() => {
    if (!roomCode) return undefined
    let active = true
    const data = {}
    const loaded = new Set()
    const errors = {}
    const emit = () => {
      if (active) setSnapshot({ key, data: { ...data }, ready: loaded.size === JOURNEY_SOURCES.length, errors: { ...errors } })
    }
    const unsubs = JOURNEY_SOURCES.map((source) => subscribe(roomCode, source, (value) => {
      data[source] = value || EMPTY
      loaded.add(source)
      delete errors[source]
      emit()
    }, (error) => {
      errors[source] = error.message || '학습 기록을 읽을 권한이 없습니다.'
      emit()
    }))
    return () => { active = false; unsubs.forEach((unsubscribe) => unsubscribe?.()) }
  }, [roomCode, key])
  const current = snapshot?.key === key ? snapshot : null
  return {
    data: current?.data || EMPTY,
    ready: !!current?.ready && !Object.keys(current?.errors || EMPTY).length,
    error: Object.values(current?.errors || EMPTY).join('\n'),
    retry: () => setAttempt((n) => n + 1),
  }
}
