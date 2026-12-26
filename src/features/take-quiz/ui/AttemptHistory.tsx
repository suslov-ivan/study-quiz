import { useI18n } from '#shared/i18n'
import type { Attempt } from '#entities/attempt'
import type { ExamRules, ExamWeights } from '#entities/subject'
import { examAttemptGrade } from '../model/exam.ts'
import { keyedItems } from '#shared/lib/keyedItems'
import styles from './TakeQuiz.module.scss'

export function AttemptHistory({
  attempts,
  rules,
  weights,
}: Readonly<{ attempts: Attempt[]; rules?: ExamRules; weights?: ExamWeights }>) {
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
                ? number(examAttemptGrade(attempt, rules, weights).points) + ' / ' + rules.maxScore
                : t(attempt.mode) + ' · ' + number(attempt.score) + ' / ' + number(attempt.total)}
            </li>
          ),
        )}
      </ol>
    </details>
  )
}
