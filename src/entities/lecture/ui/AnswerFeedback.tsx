import { useI18n } from '#shared/i18n'
import type { Answer, Question } from '../model/types.ts'
import { describeAnswer, isCorrect } from '../model/answer.ts'
import { Icon } from '#shared/ui/Icon.tsx'
import { RichAnswer, RichContent } from './RichContent.tsx'
import styles from './AnswerFeedback.module.scss'

export function AnswerFeedback({
  question,
  answer,
}: {
  question: Question
  answer: Answer | null
}) {
  const { t } = useI18n()
  const correct = isCorrect(question, answer)
  const answerText = describeAnswer(question, answer)
  return (
    <div className={correct ? styles.correct : styles.incorrect}>
      <strong className={styles.status}>
        <Icon
          name={correct ? 'check' : answer === null ? 'info' : 'close'}
          width="18"
          height="18"
        />
        {t(
          answer === null ? 'answerSkipped' : correct ? 'answerMatchesKey' : 'answerDiffersFromKey',
        )}
      </strong>
      <dl className={styles.answers}>
        <div>
          <dt>{t('yourAnswer')}</dt>
          <dd>
            {answerText ? (
              <span lang="ru">
                <RichAnswer question={question} answer={answer} />
              </span>
            ) : (
              t('noAnswer')
            )}
          </dd>
        </div>
        <div>
          <dt>{t('keyAnswer')}</dt>
          <dd lang="ru">
            <RichAnswer question={question} />
          </dd>
        </div>
      </dl>
      {question.explanation && (
        <div className={styles.explanation}>
          <h4>{t('flashcardExplanation')}</h4>
          <p lang="ru">
            <RichContent fallback={question.explanation} />
          </p>
        </div>
      )}
    </div>
  )
}
