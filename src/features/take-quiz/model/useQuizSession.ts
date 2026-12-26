import { useState } from 'react'
import { readHistory, saveAttempt } from '#entities/attempt'
import type { Attempt, Mode } from '#entities/attempt'
import type { Answer, Question } from '#entities/lecture'
import { advanceRun, createRun, emptyAnswer, hasAnswer, snapshotMissedAnswers } from './session.ts'
import type { Result, Run, StudyRun } from './session.ts'
import {
  examAnswer,
  finishExam,
  navigateExam,
  nextExamQuestion,
  updateExamAnswer,
} from './examSession.ts'

export function useQuizSession(historyKey: string, mode: Mode) {
  const [run, setRun] = useState<Run>()
  const [result, setResult] = useState<Result>()
  const [studyAnswer, setStudyAnswer] = useState<Answer>('')

  const answer = run?.mode === 'exam' ? examAnswer(run) : studyAnswer

  function start(questions: Question[]) {
    if (!questions.length) {
      return
    }
    setResult(undefined)
    setStudyAnswer(emptyAnswer(questions[0]))
    setRun(createRun(questions, mode))
  }

  function setAnswer(value: Answer) {
    if (run?.mode === 'exam') {
      setRun((current) =>
        current?.mode === 'exam' && current.index === run.index
          ? updateExamAnswer(current, value)
          : current,
      )
    } else {
      setStudyAnswer(value)
    }
  }

  function submit() {
    if (run?.mode !== 'study') {
      return
    }
    if (run.review !== undefined) {
      advance(run, run.review)
    } else if (hasAnswer(studyAnswer)) {
      setRun({ ...run, review: studyAnswer })
    }
  }

  function skip() {
    if (run?.mode !== 'study' || run.review !== undefined) {
      return
    }
    setStudyAnswer(emptyAnswer(run.questions[run.index]))
    setRun({ ...run, review: null })
  }

  function complete(completed: Run, attempt: Attempt) {
    const datedAttempt = { ...attempt, completedAt: new Date().toISOString() }
    if (completed.mode === 'study') {
      datedAttempt.missedAnswers = snapshotMissedAnswers(completed, attempt.missed)
    }
    const saved = saveAttempt(historyKey, datedAttempt)
    setResult({ run: completed, attempt: datedAttempt, saved })
    setRun(undefined)
  }

  function advance(run: StudyRun, response: Answer | null) {
    const next = advanceRun(run, response)
    if (next.type === 'finished') {
      complete(next.run, next.attempt)
      return
    }
    setStudyAnswer(next.answer)
    setRun(next.run)
  }

  function goToQuestion(index: number) {
    setRun((current) => (current?.mode === 'exam' ? navigateExam(current, index) : current))
  }

  function nextQuestion() {
    setRun((current) => (current?.mode === 'exam' ? nextExamQuestion(current) : current))
  }

  function clearAnswer() {
    setRun((current) => (current?.mode === 'exam' ? updateExamAnswer(current, null) : current))
  }

  function finish() {
    if (run?.mode === 'exam') {
      const completed = finishExam(run)
      complete(completed.run, completed.attempt)
    }
  }

  return {
    run,
    result,
    answer,
    setAnswer,
    history: readHistory(historyKey),
    start,
    submit,
    skip,
    goToQuestion,
    nextQuestion,
    clearAnswer,
    finish,
    leaveRun: () => setRun(undefined),
    leaveResult: () => setResult(undefined),
  }
}
