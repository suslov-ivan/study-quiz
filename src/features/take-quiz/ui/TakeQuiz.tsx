import { useI18n } from '#shared/i18n'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Attempt } from '#entities/attempt'
import type { Lecture, Question } from '#entities/lecture'
import {
  examVariantHistoryKey,
  filterPracticeQuestions,
  trainingQuestions,
} from '#entities/subject'
import type { ExamRules, FixedExam, TrainingBank } from '#entities/subject'
import { buildExam, canBuildExam, examWeightTotal } from '../model/exam.ts'
import { prepare } from '../model/session.ts'
import { useQuizSession } from '../model/useQuizSession.ts'
import { AttemptHistory } from './AttemptHistory.tsx'
import { ExamQuestion } from './ExamQuestion.tsx'
import { QuizQuestion } from './QuizQuestion.tsx'
import { QuizResult } from './QuizResult.tsx'
import { QuizSetup } from './QuizSetup.tsx'
import { TrainingHistory } from './TrainingHistory.tsx'
import styles from './TakeQuiz.module.scss'
import pageStyles from '#shared/ui/page.module.scss'
import { Icon } from '#shared/ui/Icon.tsx'

type Props =
  | {
      bank: TrainingBank
      lectures?: never
      rules?: never
      historyKey?: never
      fixedExams?: never
      subjectTitle?: never
      overview?: never
    }
  | {
      bank?: never
      lectures: Lecture[]
      rules: ExamRules
      historyKey: string
      fixedExams?: FixedExam[]
      subjectTitle: string
      overview: ReactNode
    }

export function TakeQuiz({
  bank,
  lectures,
  rules,
  historyKey,
  fixedExams = [],
  subjectTitle,
  overview,
}: Props) {
  const { locale, t, number } = useI18n()
  const exam = !bank
  const [variantId, setVariantId] = useState('classic')
  const fixed = fixedExams.find((variant) => variant.id === variantId)
  const activeRules = fixed?.rules ?? rules
  const sessionKey = bank
    ? bank.id
    : fixed
      ? examVariantHistoryKey(historyKey, fixed.id)
      : historyKey
  const session = useQuizSession(sessionKey, exam ? 'exam' : 'study')
  const heading = useRef<HTMLHeadingElement>(null)
  const { run, result } = session
  const position = run?.index
  useEffect(() => {
    heading.current?.focus()
  }, [position, result])

  const [sourceId, setSourceId] = useState('all')
  const [includePractice, setIncludePractice] = useState(true)
  const sourceQuestions = trainingQuestions(bank, sourceId)
  const questions = filterPracticeQuestions(sourceQuestions, includePractice)
  const practiceCount =
    sourceQuestions.length - filterPracticeQuestions(sourceQuestions, false).length
  const examPracticeCount =
    lectures?.reduce(
      (count, lecture) =>
        count + lecture.questions.filter((question) => question.source === 'practice').length,
      0,
    ) ?? 0
  const examLectures = lectures?.map((lecture) => ({
    ...lecture,
    questions: filterPracticeQuestions(lecture.questions, includePractice),
  }))
  const availableTypes = [...new Set(questions.map((question) => question.type))]
  const [selectedTypes, setSelectedTypes] = useState(availableTypes)
  const [requestedCount, setRequestedCount] = useState(0)
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const eligible = questions.filter((question) => selectedTypes.includes(question.type))
  const limit = requestedCount < eligible.length ? requestedCount : 0

  function changeSource(id: string) {
    const nextQuestions = trainingQuestions(bank, id)
    setSourceId(id)
    setSelectedTypes([...new Set(nextQuestions.map((question) => question.type))])
    setRequestedCount(0)
  }

  function changeIncludePractice(value: boolean) {
    setIncludePractice(value)
    setRequestedCount(0)
  }

  function toggleType(type: Question['type']) {
    setSelectedTypes((types) =>
      types.includes(type) ? types.filter((item) => item !== type) : [...types, type],
    )
    setRequestedCount(0)
  }

  function start() {
    if (fixed) {
      session.start(prepare(fixed.questions, false, false))
    } else if (examLectures && rules) {
      session.start(prepare(buildExam(examLectures, rules), false, true))
    } else {
      session.start(prepare(eligible, shuffleQuestions, shuffleOptions, limit || eligible.length))
    }
  }

  function retry(attempt: Attempt) {
    const missed = new Set(attempt.missed)
    const reviewQuestions =
      (result?.run.questions ?? bank?.questions)?.filter((question) => missed.has(question.id)) ??
      []
    session.start(prepare(reviewQuestions, shuffleQuestions, shuffleOptions))
  }

  if (run?.mode === 'exam') {
    return (
      <ExamQuestion
        run={run}
        subjectTitle={subjectTitle ?? t('examTitle')}
        variantTitle={
          fixed
            ? locale === 'en' && fixed.englishTitle
              ? fixed.englishTitle
              : fixed.title
            : fixedExams.length > 0
              ? t('examClassic')
              : undefined
        }
        weight={fixed?.weights[run.questions[run.index].id]}
        answer={session.answer}
        setAnswer={session.setAnswer}
        heading={heading}
        goTo={session.goToQuestion}
        next={session.nextQuestion}
        clear={session.clearAnswer}
        finish={session.finish}
        leave={session.leaveRun}
      />
    )
  }
  if (run) {
    return (
      <QuizQuestion
        key={run.index}
        run={run}
        answer={session.answer}
        setAnswer={session.setAnswer}
        heading={heading}
        submit={session.submit}
        skip={session.skip}
        leave={session.leaveRun}
      />
    )
  }
  if (result) {
    const content = (
      <QuizResult
        result={result}
        heading={heading}
        retry={exam ? undefined : retry}
        rules={activeRules}
        weights={fixed?.weights}
        restart={start}
        configure={session.leaveResult}
      />
    )
    return exam ? (
      <div className={pageStyles.narrow}>
        {overview}
        {content}
      </div>
    ) : (
      content
    )
  }

  if (lectures && rules && activeRules) {
    const available = !!fixed || (!!examLectures && canBuildExam(examLectures, rules))

    return (
      <div className={pageStyles.narrow}>
        {overview}
        <section className={styles.panel}>
          <div className={styles.setupHeading}>
            <h2>{t('mockAssessment')}</h2>
            <p>{t('examFeedback')}</p>
          </div>
          {fixedExams.length > 0 && (
            <fieldset className={styles.examVariant}>
              <legend>{t('examVariant')}</legend>
              <div className={styles.typeOptions}>
                {[
                  { id: 'classic', title: t('examClassic') },
                  ...fixedExams.map((variant) => ({
                    id: variant.id,
                    title:
                      locale === 'en' && variant.englishTitle
                        ? variant.englishTitle
                        : variant.title,
                  })),
                ].map((variant) => (
                  <label className={styles.typeToggle} key={variant.id}>
                    <input
                      type="radio"
                      name="exam-variant"
                      checked={variantId === variant.id}
                      onChange={() => setVariantId(variant.id)}
                    />
                    <span>{variant.title}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {!fixed && examPracticeCount > 0 && (
            <div className={styles.setting}>
              <label className={styles.switchRow}>
                <span>{t('includePracticeQuestions')}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={includePractice}
                  onChange={(event) => changeIncludePractice(event.target.checked)}
                />
              </label>
              <p className={styles.hint}>
                {t('includePracticeHint', { count: examPracticeCount })}
              </p>
            </div>
          )}
          <dl className={styles.examMetrics}>
            <div>
              <dt>{t('questionCountLabel')}</dt>
              <dd>{number(activeRules.questions)}</dd>
            </div>
            <div>
              <dt>{t('maxPoints')}</dt>
              <dd>{number(activeRules.maxScore)}</dd>
            </div>
            <div>
              <dt>{t('passMark')}</dt>
              <dd>{number(activeRules.passScore)}</dd>
            </div>
          </dl>
          <p className={styles.hint}>
            {fixed
              ? t('fixedExamWeights', { max: examWeightTotal(fixed.weights) })
              : t('examWeights')}
          </p>
          {!available && (
            <p>
              <output>{t('examUnavailable')}</output>
            </p>
          )}
          <div className={styles.actions}>
            <button className={pageStyles.primary} disabled={!available} onClick={start}>
              {t('startExam')} <Icon name="arrow" width="18" height="18" />
            </button>
          </div>
          <AttemptHistory
            attempts={session.history.filter(
              (attempt) => attempt.mode === 'exam' && attempt.total === activeRules.questions,
            )}
            rules={activeRules}
            weights={fixed?.weights}
          />
        </section>
      </div>
    )
  }

  return (
    <>
      <QuizSetup
        sources={
          bank?.sources.map((source) => ({
            ...source,
            questions: filterPracticeQuestions(source.questions, includePractice),
          })) ?? []
        }
        sourceId={sourceId}
        sourceCount={trainingQuestions(bank, 'all', includePractice).length}
        changeSource={changeSource}
        practiceCount={practiceCount}
        includePractice={includePractice}
        changeIncludePractice={changeIncludePractice}
        availableTypes={availableTypes}
        selectedTypes={selectedTypes}
        toggleType={toggleType}
        availableCount={eligible.length}
        limit={limit}
        setLimit={setRequestedCount}
        shuffleQuestions={shuffleQuestions}
        setShuffleQuestions={setShuffleQuestions}
        shuffleOptions={shuffleOptions}
        setShuffleOptions={setShuffleOptions}
        start={start}
      />
      <TrainingHistory attempts={session.history} questions={bank?.questions ?? []} retry={retry} />
    </>
  )
}
