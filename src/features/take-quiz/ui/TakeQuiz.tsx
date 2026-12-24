import { useI18n } from '#shared/i18n'
import { useEffect, useRef, useState } from 'react'
import type { Attempt } from '#entities/attempt'
import type { Lecture, Question } from '#entities/lecture'
import type { ExamRules } from '#entities/subject'
import { buildExam, canBuildExam } from '../model/exam.ts'
import { prepare } from '../model/session.ts'
import { useQuizSession } from '../model/useQuizSession.ts'
import { AttemptHistory } from './AttemptHistory.tsx'
import { QuizQuestion } from './QuizQuestion.tsx'
import { QuizResult } from './QuizResult.tsx'
import { QuizSetup } from './QuizSetup.tsx'
import styles from './TakeQuiz.module.scss'

type TrainingBank = Pick<Lecture, 'id' | 'questions'>
type Props = { bank: TrainingBank; lectures?: never; rules?: never; historyKey?: never } | { bank?: never; lectures: Lecture[]; rules: ExamRules; historyKey: string }

export function TakeQuiz({ bank, lectures, rules, historyKey }: Props) {
  const { t } = useI18n()
  const exam = !bank
  const session = useQuizSession(bank?.id ?? historyKey!, exam ? 'exam' : 'study')
  const heading = useRef<HTMLHeadingElement>(null)
  const { run, result } = session
  const position = run?.index
  useEffect(() => { heading.current?.focus() }, [position, result])

  const questions = bank?.questions ?? []
  const availableTypes = [...new Set(questions.map(question => question.type))]
  const [selectedTypes, setSelectedTypes] = useState(availableTypes)
  const [requestedCount, setRequestedCount] = useState(0)
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const eligible = questions.filter(question => selectedTypes.includes(question.type))
  const limit = requestedCount < eligible.length ? requestedCount : 0

  function toggleType(type: Question['type']) {
    setSelectedTypes(types => types.includes(type) ? types.filter(item => item !== type) : [...types, type])
    setRequestedCount(0)
  }

  function start() {
    if (lectures && rules) session.start(prepare(buildExam(lectures, rules), false, true))
    else session.start(prepare(eligible, shuffleQuestions, shuffleOptions, limit || eligible.length))
  }

  function retry(attempt: Attempt) {
    const missed = questions.filter(question => attempt.missed.includes(question.id))
    session.start(prepare(missed, shuffleQuestions, shuffleOptions))
  }

  if (run) {
    return <QuizQuestion run={run} answer={session.answer} setAnswer={session.setAnswer}
      heading={heading} submit={session.submit} skip={session.skip} leave={session.leaveRun} />
  }
  if (result) {
    return <QuizResult result={result} heading={heading}
      retry={exam ? undefined : retry} rules={rules} restart={start} configure={session.leaveResult} />
  }

  if (lectures && rules) {
    const available = canBuildExam(lectures, rules)

    return <section className={styles.panel}>
      <h2>{t('mockAssessment')}</h2>
      <p>{t('examSize', { count: rules.questions })}</p>
      <p>{t('examThreshold', { max: rules.maxScore, pass: rules.passScore })}</p>
      <p>{t('examWeights')}</p>
      {!available && <p role="status">{t('examUnavailable')}</p>}
      <div className={styles.actions}><button disabled={!available} onClick={start}>{t('startExam')}</button></div>
      <AttemptHistory attempts={session.history.filter(attempt => attempt.mode === "exam" && attempt.total === rules.questions)} rules={rules} />
    </section>
  }

  const [last] = session.history
  const retryLast = last && questions.some(question => last.missed.includes(question.id))
    ? () => retry(last) : undefined

  return <>
    <QuizSetup availableTypes={availableTypes} selectedTypes={selectedTypes} toggleType={toggleType}
      availableCount={eligible.length} limit={limit} setLimit={setRequestedCount}
      shuffleQuestions={shuffleQuestions} setShuffleQuestions={setShuffleQuestions}
      shuffleOptions={shuffleOptions} setShuffleOptions={setShuffleOptions} start={start} retryLast={retryLast} />
    <AttemptHistory attempts={session.history} />
  </>
}
