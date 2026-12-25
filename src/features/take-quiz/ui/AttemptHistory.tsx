import { useI18n } from '#shared/i18n'
import type { Attempt } from '#entities/attempt'
import type { ExamRules } from '#entities/subject'
import { examGrade } from '../model/exam.ts'
import { keyedItems } from '#shared/lib/keyedItems'
import styles from './TakeQuiz.module.scss'

export function AttemptHistory({
  attempts,
  rules,
}: Readonly<{ attempts: Attempt[]; rules?: ExamRules }>) {
  const { t, number } = useI18n()
  if (!attempts.length) {
    return null
  }

  return (
    <details className={styles.history}>
      <summary>{t('history')}</summary>
      <ol>
        {keyedItems(attempts, (attempt) => JSON.stringify(attempt)).map(
          ({ item: attempt, key }) => (
            <li key={key}>
              {rules
                ? number(examGrade(attempt.score, rules).points) + ' / ' + rules.maxScore
                : t(attempt.mode) + ' · ' + number(attempt.score) + ' / ' + number(attempt.total)}
            </li>
          ),
        )}
      </ol>
    </details>
  )
}
