import type { ReactNode } from 'react'
import { useI18n } from '#shared/i18n'
import type { Answer, Question } from '../model/types.ts'
import { describeAnswer, isCorrect } from '../model/answer.ts'
import { questionExplanation } from '../model/explanation.ts'
import { Icon } from '#shared/ui/Icon.tsx'
import { RichAnswer, RichContent } from './RichContent.tsx'
import styles from './AnswerFeedback.module.scss'

export function AnswerFeedback({
  question,
  answer,
}: Readonly<{
  question: Question
  answer: Answer | null
}>) {
  const answerText = describeAnswer(question, answer)
  return (
    <Feedback
      question={question}
      correct={isCorrect(question, answer)}
      skipped={answer === null}
      answerContent={
        answerText && (
          <span lang="ru">
            <RichAnswer question={question} answer={answer} />
          </span>
        )
      }
    />
  )
}

export function SavedMistakeFeedback({
  question,
  answer,
}: Readonly<{ question: Question; answer?: string | null }>) {
  const { t } = useI18n()
  return (
    <Feedback
      question={question}
      correct={false}
      skipped={answer === null}
      showStatus={answer !== undefined}
      answerContent={
        answer === undefined
          ? t('pastAnswerUnavailable')
          : answer && (
              <span lang="ru">
                <RichContent fallback={answer} />
              </span>
            )
      }
    />
  )
}

function Feedback({
  question,
  correct,
  skipped,
  showStatus = true,
  answerContent,
}: Readonly<{
  question: Question
  correct: boolean
  skipped: boolean
  showStatus?: boolean
  answerContent: ReactNode
}>) {
  const { t } = useI18n()
  const explanation = questionExplanation(question)
  const resultIcon = correct ? 'check' : 'close'
  const resultMessage = correct ? 'answerMatchesKey' : 'answerDiffersFromKey'
  return (
    <div className={correct ? styles.correct : styles.incorrect}>
      {showStatus && (
        <strong className={styles.status}>
          <Icon name={skipped ? 'info' : resultIcon} width="18" height="18" />
          {t(skipped ? 'answerSkipped' : resultMessage)}
        </strong>
      )}
      <dl className={styles.answers}>
        <div>
          <dt>{t('yourAnswer')}</dt>
          <dd>{answerContent || t('noAnswer')}</dd>
        </div>
        <div>
          <dt>{t('keyAnswer')}</dt>
          <dd lang="ru">
            <RichAnswer question={question} />
          </dd>
        </div>
      </dl>
      {explanation && (
        <div className={styles.explanation}>
          <h4>{t('flashcardExplanation')}</h4>
          <p lang="ru">
            <RichContent fallback={explanation} />
          </p>
        </div>
      )}
    </div>
  )
}
