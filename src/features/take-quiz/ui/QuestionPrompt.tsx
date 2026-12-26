import type { Ref } from 'react'
import type { Question } from '#entities/lecture'
import { QuestionSourceBadge, RichContent } from '#entities/lecture/ui'
import { useI18n } from '#shared/i18n'
import styles from './TakeQuiz.module.scss'

type Props = {
  question: Question
  heading: Ref<HTMLHeadingElement>
  weight?: number
}

export function QuestionPrompt({ question, heading, weight }: Readonly<Props>) {
  const { t } = useI18n()
  return (
    <>
      <div className={styles.questionType}>
        {t(question.type)}
        {weight !== undefined && (
          <> · {weight === 0 ? t('ungradedQuestion') : t('questionWeight', { points: weight })}</>
        )}
      </div>
      <h2 className={styles.questionHeading} ref={heading} tabIndex={-1} lang="ru">
        <RichContent parts={question.promptParts} fallback={question.prompt} />
      </h2>
      <QuestionSourceBadge question={question} />
      {question.context && (
        <p className={styles.questionContext} lang="ru">
          <RichContent fallback={question.context} />
        </p>
      )}
    </>
  )
}
