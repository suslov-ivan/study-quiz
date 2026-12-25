import { useI18n } from '#shared/i18n'
import type { Attempt } from '#entities/attempt'
import type { ExamRules } from '#entities/subject'
import { examGrade } from '../model/exam.ts'
import styles from './TakeQuiz.module.scss'

export function AttemptHistory({ attempts, rules }: { attempts: Attempt[]; rules?: ExamRules }) {
  const { t, number } = useI18n()
  if (!attempts.length) {
    return null
  }

  return (
    <details className={styles.history}>
      <summary>{t('history')}</summary>
      <ol>
        {attempts.map((attempt, index) => (
          <li key={index}>
            {rules
              ? number(examGrade(attempt.score, rules).points) + ' / ' + rules.maxScore
              : t(attempt.mode) + ' · ' + number(attempt.score) + ' / ' + number(attempt.total)}
          </li>
        ))}
      </ol>
    </details>
  )
}
