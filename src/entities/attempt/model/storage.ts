import type { Attempt } from './types.ts'

function storageKey(lectureId: string) {
  return 'study-quiz:v1:' + lectureId
}

function isAttempt(value: unknown): value is Attempt {
  if (!value || typeof value !== 'object') {
    return false
  }
  const item = value as Attempt
  return (
    (item.mode === 'study' || item.mode === 'exam') &&
    (item.completedAt === undefined ||
      (typeof item.completedAt === 'string' && Number.isFinite(Date.parse(item.completedAt)))) &&
    Number.isInteger(item.total) &&
    item.total > 0 &&
    Number.isInteger(item.score) &&
    item.score >= 0 &&
    item.score <= item.total &&
    Array.isArray(item.missed) &&
    item.missed.length === item.total - item.score &&
    item.missed.every((id) => typeof id === 'string') &&
    (item.missedAnswers === undefined ||
      (Array.isArray(item.missedAnswers) &&
        item.missedAnswers.length === item.missed.length &&
        item.missedAnswers.every((answer) => answer === null || typeof answer === 'string')))
  )
}

export function readHistory(lectureId: string): Attempt[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(lectureId)) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isAttempt) : []
  } catch {
    return []
  }
}

export function saveAttempt(lectureId: string, attempt: Attempt) {
  try {
    localStorage.setItem(
      storageKey(lectureId),
      JSON.stringify([attempt, ...readHistory(lectureId)].slice(0, 20)),
    )
    return true
  } catch {
    return false
  }
}
