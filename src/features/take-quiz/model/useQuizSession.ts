import { useState } from 'react'
import { readHistory, saveAttempt } from '#entities/attempt'
import type { Mode } from '#entities/attempt'
import type { Answer, Question } from '#entities/lecture'
import { emptyAnswer, hasAnswer, summarize } from './session.ts'
import type { Result, Run } from './session.ts'

export function useQuizSession(historyKey: string, mode: Mode) {
  const [run, setRun] = useState<Run>()
  const [result, setResult] = useState<Result>()
  const [answer, setAnswer] = useState<Answer>('')

  function start(questions: Question[]) {
    if (!questions.length) return
    setResult(undefined)
    setAnswer(emptyAnswer(questions[0]))
    setRun({ questions, mode, index: 0, answers: [] })
  }

  function submit() {
    if (!run) return
    if (run.review !== undefined) {
      advance(run, run.review)
    } else if (hasAnswer(answer)) {
      recordResponse(run, answer)
    }
  }

  function skip() {
    if (!run || run.review !== undefined) return
    setAnswer(emptyAnswer(run.questions[run.index]))
    recordResponse(run, null)
  }

  function recordResponse(run: Run, response: Answer | null) {
    if (run.mode === 'study') setRun({ ...run, review: response })
    else advance(run, response)
  }

  function advance(run: Run, response: Answer | null) {
    const answers = [...run.answers, response]
    const index = run.index + 1
    if (index === run.questions.length) {
      const attempt = summarize(run.questions, answers, mode)
      setResult({ run: { ...run, answers }, attempt, saved: saveAttempt(historyKey, attempt) })
      setRun(undefined)
      return
    }

    setAnswer(emptyAnswer(run.questions[index]))
    setRun({ ...run, index, answers, review: undefined })
  }

  return {
    run, result, answer, setAnswer, history: readHistory(historyKey), start, submit, skip,
    leaveRun: () => setRun(undefined),
    leaveResult: () => setResult(undefined),
  }
}
