import { isCorrect } from '#entities/lecture'
import type { StudySettings } from '#shared/settings'
import type { Run } from './session.ts'

export function autoAdvanceDelay(run: Run, settings: StudySettings): number | undefined {
  if (run.mode !== 'study' || run.review == null || settings.autoAdvanceMode === 'manual') {
    return
  }
  if (settings.autoAdvanceMode === 'correct' && !isCorrect(run.questions[run.index], run.review)) {
    return
  }
  return settings.autoAdvanceDelay * 1000
}

type Clock = {
  now: () => number
  setTimeout: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>
  clearTimeout: (timer: ReturnType<typeof setTimeout>) => void
}

const defaultClock: Clock = {
  now: () => performance.now(),
  setTimeout: (callback, delay) => setTimeout(callback, delay),
  clearTimeout: (timer) => clearTimeout(timer),
}

export function scheduleAutoAdvance(
  delayMs: number,
  onTick: (seconds: number) => void,
  onAdvance: () => void,
  clock = defaultClock,
) {
  const deadline = clock.now() + delayMs
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function tick() {
    if (stopped) {
      return
    }
    const remaining = deadline - clock.now()
    if (remaining <= 0) {
      stopped = true
      onAdvance()
      return
    }
    onTick(Math.ceil(remaining / 1000))
    if (!stopped) {
      timer = clock.setTimeout(tick, Math.min(1000, remaining))
    }
  }

  tick()
  return () => {
    stopped = true
    if (timer !== undefined) {
      clock.clearTimeout(timer)
    }
  }
}
