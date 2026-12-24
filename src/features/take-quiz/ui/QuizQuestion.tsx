import { useI18n } from '#shared/i18n'
import { useRef } from 'react'
import type { Ref } from 'react'
import type { Answer } from '#entities/lecture'
import { AnswerFeedback, AnswerField, QuestionSourceBadge, RichContent } from '#entities/lecture/ui'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import { hasAnswer } from '../model/session.ts'
import type { Run } from '../model/session.ts'
import styles from './TakeQuiz.module.scss'

type Props = {
  run: Run
  answer: Answer
  setAnswer: (answer: Answer) => void
  heading: Ref<HTMLHeadingElement>
  submit: () => void
  skip: () => void
  leave: () => void
}

export function QuizQuestion({ run, answer, setAnswer, heading, submit, skip, leave }: Props) {
  const { t, percent } = useI18n()
  const question = run.questions[run.index]
  const review = run.review
  const confirm = useRef<HTMLDialogElement>(null)
  return <section className={styles.panel}>
      <div className={styles.progressLabel}>
        <span>{t('progress', { current: run.index + 1, total: run.questions.length })}</span>
        <span>{percent((run.index + 1) / run.questions.length)}</span>
      </div>
      <progress aria-label={t('progressLabel')} value={run.index + 1} max={run.questions.length} />
      <div className={styles.questionType}>{t(question.type)}</div>
      <h2 className={styles.questionHeading} ref={heading} tabIndex={-1} lang="ru"><RichContent parts={question.promptParts} fallback={question.prompt}/></h2>
      <QuestionSourceBadge question={question} />
      {question.context && <p className={styles.questionContext} lang="ru">{question.context}</p>}
      <form onSubmit={event => { event.preventDefault(); submit() }}>
        <AnswerField key={question.id} question={question} answer={answer} setAnswer={setAnswer} locked={review !== undefined} />
        {review !== undefined && <div role="status"><AnswerFeedback question={question} answer={review} /></div>}
        <div className={styles.questionActions}>
          <button type="button" className={styles.exitLink} onClick={() => confirm.current?.showModal()}>{t('leave')}</button>
          <div>
            {review === undefined && <button type="button" className={pageStyles.secondary} onClick={skip}>{t('skipQuestion')}</button>}
            <button className={pageStyles.primary} disabled={review === undefined && !hasAnswer(answer)}>
              {run.mode === 'study' && review === undefined ? t('check') :
                run.index + 1 === run.questions.length ? t('finish') : t('next')}<Icon name="arrow" width="18" height="18"/>
            </button>
          </div>
        </div>
      </form>
      <dialog ref={confirm} className={styles.confirm} aria-labelledby="exit-question">
        <form method="dialog">
          <h2 id="exit-question">{t('exitConfirm')}</h2>
          <div className={styles.actions}>
            <button className={pageStyles.primary} autoFocus>{t('cancelExit')}</button>
            <button type="button" className={pageStyles.secondary} onClick={() => { confirm.current?.close(); leave() }}>{t('exitNow')}</button>
          </div>
        </form>
      </dialog>
    </section>
}
