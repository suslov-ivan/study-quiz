import type { Attempt } from './types.ts'

export function summarizeAttempts(attempts: readonly Attempt[]) {
  let answered = 0
  let matched = 0
  let best: Attempt | undefined

  for (const attempt of attempts) {
    answered += attempt.total
    matched += attempt.score
    if (!best || attempt.score * best.total > best.score * attempt.total) {
      best = attempt
    }
  }

  return {
    count: attempts.length,
    answered,
    matched,
    accuracy: answered ? matched / answered : undefined,
    latest: attempts[0],
    best,
  }
}
