import { useId, useRef } from 'react'
import type { Ref } from 'react'
import type { Answer } from '#entities/lecture'
import { AnswerField } from '#entities/lecture/ui'
import { useI18n } from '#shared/i18n'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import { examProgress } from '../model/examSession.ts'
import { hasAnswer } from '../model/session.ts'
import type { ExamRun } from '../model/session.ts'
import { ExamNavigator, ExamProgress } from './ExamNavigator.tsx'
import { QuestionPrompt } from './QuestionPrompt.tsx'
import { QuizConfirmation } from './QuizConfirmation.tsx'
import quizStyles from './TakeQuiz.module.scss'
import styles from './ExamQuestion.module.scss'

type Props = {
  run: ExamRun
  subjectTitle: string
  variantTitle?: string
  weight?: number
  answer: Answer
  setAnswer: (answer: Answer) => void
  heading: Ref<HTMLHeadingElement>
  goTo: (index: number) => void
  next: () => void
  clear: () => void
  finish: () => void
  leave: () => void
}

const statusLabels = {
  answered: 'examAnswered',
  partial: 'examPartial',
  unanswered: 'examUnanswered',
} as const

export function ExamQuestion({
  run,
  subjectTitle,
  variantTitle,
  weight,
  answer,
  setAnswer,
  heading,
  goTo,
  next,
  clear,
  finish,
  leave,
}: Readonly<Props>) {
  const { t, number } = useI18n()
  const exitDialog = useRef<HTMLDialogElement>(null)
  const finishDialog = useRef<HTMLDialogElement>(null)
  const navigationDialog = useRef<HTMLDialogElement>(null)
  const navigationHeading = useId()
  const total = run.questions.length
  const question = run.questions[run.index]
  const last = run.index === total - 1
  const progress = examProgress(run)
  const { statuses, answered, partial, unanswered } = progress
  const status = statuses[run.index].status
  const untouched = run.answers[run.index] === null

  function confirmFinish() {
    navigationDialog.current?.close()
    finishDialog.current?.showModal()
  }

  function navigateFromDialog(index: number) {
    navigationDialog.current?.close()
    goTo(index)
  }

  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <div className={styles.title}>
          <p>{variantTitle ?? t('examTitle')}</p>
          <h1>{subjectTitle}</h1>
        </div>
        <button
          type="button"
          className={pageStyles.secondary + ' ' + styles.exit}
          aria-label={t('exitExam')}
          onClick={() => exitDialog.current?.showModal()}
        >
          <Icon name="close" width="16" height="16" />
          {t('examExitShort')}
        </button>
      </header>

      <div className={styles.layout}>
        <section className={quizStyles.panel + ' ' + styles.questionCard}>
          <div className={styles.questionToolbar}>
            <div className={styles.questionPosition}>
              <strong>{t('progress', { current: run.index + 1, total })}</strong>
              <span className={styles.currentStatus} data-status={status}>
                {t(statusLabels[status])}
              </span>
            </div>
            <button
              type="button"
              className={pageStyles.secondary + ' ' + styles.mobileNavigation}
              aria-haspopup="dialog"
              onClick={() => navigationDialog.current?.showModal()}
            >
              <Icon name="list" width="18" height="18" />
              {t('examAllQuestions')}
            </button>
          </div>
          <div className={styles.questionProgress}>
            <ExamProgress answered={answered} total={total} />
          </div>
          <QuestionPrompt question={question} heading={heading} weight={weight} />
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (last) {
                confirmFinish()
              } else {
                next()
              }
            }}
          >
            <AnswerField
              key={question.id}
              question={question}
              answer={answer}
              setAnswer={setAnswer}
              locked={false}
            />
            <div className={styles.answerActions}>
              {untouched && hasAnswer(answer) && (
                <button
                  type="button"
                  className={styles.textAction}
                  onClick={() => setAnswer(answer)}
                >
                  {t('saveExamAnswer')}
                </button>
              )}
              <button
                type="button"
                className={styles.textAction}
                onClick={clear}
                disabled={untouched}
              >
                {t('clearExamAnswer')}
              </button>
            </div>
            <div className={styles.questionActions}>
              <button
                type="button"
                className={pageStyles.secondary}
                disabled={run.index === 0}
                aria-label={t('previousQuestion')}
                onClick={() => goTo(run.index - 1)}
              >
                <Icon name="left" width="18" height="18" />
                {t('examPreviousShort')}
              </button>
              <button
                type="submit"
                className={pageStyles.primary}
                aria-label={t(last ? 'finishExam' : 'next')}
              >
                {t(last ? 'finishExam' : 'examNextShort')}
                <Icon name={last ? 'check' : 'arrow'} width="18" height="18" />
              </button>
            </div>
          </form>
        </section>
        <section className={styles.navigationPanel} aria-label={t('examAllQuestions')}>
          <h2 className={styles.navigatorTitle}>{t('examAllQuestions')}</h2>
          <ExamNavigator
            progress={progress}
            current={run.index}
            goTo={goTo}
            finish={confirmFinish}
          />
        </section>
      </div>

      <dialog
        className={styles.navigationDialog}
        ref={navigationDialog}
        aria-labelledby={navigationHeading}
      >
        <div className={styles.dialogHeader}>
          <h2 id={navigationHeading} className={styles.navigatorTitle}>
            {t('examNavigation')}
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label={t('examCloseNavigation')}
            onClick={() => navigationDialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className={styles.dialogProgress}>
          <ExamProgress answered={answered} total={total} />
        </div>
        <ExamNavigator
          progress={progress}
          current={run.index}
          goTo={navigateFromDialog}
          finish={confirmFinish}
        />
      </dialog>

      <QuizConfirmation
        dialog={finishDialog}
        title={t('finishExamConfirm')}
        description={
          <>
            <dl className={styles.finishSummary}>
              {(['answered', 'partial', 'unanswered'] as const).map((item) => (
                <div className={styles.summaryRow} key={item}>
                  <dt>{t(statusLabels[item])}</dt>
                  <dd>{number({ answered, partial, unanswered }[item])}</dd>
                </div>
              ))}
            </dl>
            <p className={styles.finishWarning} data-incomplete={partial + unanswered > 0}>
              {t(
                partial + unanswered > 0
                  ? 'finishExamIncompleteWarning'
                  : 'finishExamCompleteWarning',
              )}
            </p>
          </>
        }
        cancelLabel={t('continueExam')}
        confirmLabel={t('finishExam')}
        confirm={finish}
        primaryConfirm
      />
      <QuizConfirmation
        dialog={exitDialog}
        title={t('exitExamConfirm')}
        cancelLabel={t('continueExam')}
        confirmLabel={t('exitNow')}
        confirm={leave}
      />
    </div>
  )
}
