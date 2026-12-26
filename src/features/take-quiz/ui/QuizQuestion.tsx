import { useI18n } from '#shared/i18n'
import { useSettings } from '#shared/settings'
import { useRef } from 'react'
import type { Ref } from 'react'
import { isCorrect, type Answer } from '#entities/lecture'
import { AnswerFeedback, AnswerField } from '#entities/lecture/ui'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import { autoAdvanceDelay } from '../model/autoAdvance.ts'
import { useAutoAdvance } from '../model/useAutoAdvance.ts'
import { hasAnswer } from '../model/session.ts'
import type { StudyRun } from '../model/session.ts'
import { QuestionPrompt } from './QuestionPrompt.tsx'
import { QuizConfirmation } from './QuizConfirmation.tsx'
import styles from './TakeQuiz.module.scss'

type Props = {
  run: StudyRun
  answer: Answer
  setAnswer: (answer: Answer) => void
  heading: Ref<HTMLHeadingElement>
  submit: () => void
  skip: () => void
  leave: () => void
}

export function QuizQuestion({
  run,
  answer,
  setAnswer,
  heading,
  submit,
  skip,
  leave,
}: Readonly<Props>) {
  const { t, percent } = useI18n()
  const question = run.questions[run.index]
  const review = run.review
  const confirm = useRef<HTMLDialogElement>(null)
  const { settings } = useSettings()
  const advanced = useRef(false)
  const lastQuestion = run.index + 1 === run.questions.length
  const progressionLabel = lastQuestion ? 'finish' : 'next'
  const actionLabel = review === undefined ? 'check' : progressionLabel
  let announcement = ''
  if (review !== undefined) {
    const resultMessage = isCorrect(question, review) ? 'answerMatchesKey' : 'answerDiffersFromKey'
    announcement = t(review === null ? 'answerSkipped' : resultMessage)
  }

  function advanceReviewed() {
    if (advanced.current) {
      return
    }
    advanced.current = true
    submit()
  }

  const { remaining, stop } = useAutoAdvance(autoAdvanceDelay(run, settings), advanceReviewed)
  return (
    <section className={styles.panel}>
      <div className={styles.progressLabel}>
        <span>{t('progress', { current: run.index + 1, total: run.questions.length })}</span>
        <span>{percent((run.index + 1) / run.questions.length)}</span>
      </div>
      <progress aria-label={t('progressLabel')} value={run.index + 1} max={run.questions.length} />
      <QuestionPrompt question={question} heading={heading} />
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (review !== undefined) {
            stop()
            advanceReviewed()
          } else {
            submit()
          }
        }}
      >
        <AnswerField
          key={question.id}
          question={question}
          answer={answer}
          setAnswer={setAnswer}
          locked={review !== undefined}
        />
        {remaining !== undefined && (
          <div className={styles.autoAdvance}>
            <span>
              {t(lastQuestion ? 'autoFinishCountdown' : 'autoAdvanceCountdown', {
                seconds: remaining,
              })}
            </span>
            <button type="button" className={styles.stopAdvance} onClick={stop}>
              {t('stayOnQuestion')}
            </button>
          </div>
        )}
        <output className={styles.announcement}>{announcement}</output>
        {review !== undefined && <AnswerFeedback question={question} answer={review} />}
        <div className={styles.questionActions}>
          <div>
            <button
              className={pageStyles.primary}
              disabled={review === undefined && !hasAnswer(answer)}
            >
              {t(actionLabel)}
              <Icon name="arrow" width="18" height="18" />
            </button>
            {review === undefined && (
              <button type="button" className={pageStyles.secondary} onClick={skip}>
                {t('skipQuestion')}
              </button>
            )}
          </div>
          <button
            type="button"
            className={styles.exitLink}
            onClick={() => {
              if (review !== undefined) {
                stop()
              }
              confirm.current?.showModal()
            }}
          >
            {t('leave')}
          </button>
        </div>
      </form>
      <QuizConfirmation
        dialog={confirm}
        title={t('exitConfirm')}
        cancelLabel={t('cancelExit')}
        confirmLabel={t('exitNow')}
        confirm={leave}
      />
    </section>
  )
}
