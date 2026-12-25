import { useCallback, useEffect, useRef, useState } from 'react'
import { scheduleAutoAdvance } from './autoAdvance.ts'

export function useAutoAdvance(delayMs: number | undefined, onAdvance: () => void) {
  const [remaining, setRemaining] = useState<number>()
  const [stopped, setStopped] = useState(false)
  const cancelRef = useRef<(() => void) | undefined>(undefined)
  const callback = useRef(onAdvance)
  useEffect(() => {
    callback.current = onAdvance
  }, [onAdvance])

  const stop = useCallback(() => {
    cancelRef.current?.()
    cancelRef.current = undefined
    setStopped(true)
    setRemaining(undefined)
  }, [])

  useEffect(() => {
    if (delayMs === undefined || stopped) {
      setRemaining(undefined)
      return
    }
    if (document.hidden) {
      stop()
      return
    }
    const cancel = scheduleAutoAdvance(delayMs, setRemaining, () => {
      if (document.hidden) {
        stop()
        return
      }
      setRemaining(undefined)
      callback.current()
    })
    cancelRef.current = cancel
    const visibility = () => {
      if (document.hidden) {
        stop()
      }
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancel()
      if (cancelRef.current === cancel) {
        cancelRef.current = undefined
      }
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [delayMs, stopped, stop])

  return { remaining, stop }
}
