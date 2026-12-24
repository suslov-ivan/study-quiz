import { useI18n } from '#shared/i18n'
import type { Ref } from 'react'
import type { Attempt } from '#entities/attempt'
import { AnswerFeedback, QuestionSourceBadge } from '#entities/lecture/ui'
import type { Result } from '../model/session.ts'
import type { ExamRules } from '#entities/subject'
import { examGrade } from '../model/exam.ts'
import styles from './TakeQuiz.module.scss'

type Props = {
  rules?: ExamRules
  result: Result
  heading: Ref<HTMLHeadingElement>
  retry?: (attempt: Attempt) => void
  restart: () => void
  configure: () => void
}

export function QuizResult({ result, heading, retry, restart, configure, rules }: Props) {
  const { t, number } = useI18n()
  const exam = result.run.mode === 'exam'
  const grade = exam && rules ? examGrade(result.attempt.score, rules) : undefined
  return <section className={styles.panel}>
      <h2 ref={heading} tabIndex={-1}>{t('result')}</h2>
      <p className={styles.score}>{number(result.attempt.score)} <span>/ {number(result.attempt.total)}</span></p>
      {grade && rules && <p><strong>{t('examPoints', { score: grade.points, max: rules.maxScore })}</strong>
        {' · '}{grade.passed ? t('passed') : t('failed')}</p>}
      <p>{t(result.run.mode)} · {t('keyMatches')}</p>
      {!result.saved && <p role="status">{t('historyUnavailable')}</p>}
      <div className={styles.actions}>
        {retry && result.attempt.missed.length > 0 && <button onClick={() => retry(result.attempt)}>{t('retryMistakes')}</button>}
        <button className={styles.secondary} onClick={restart}>{t('restart')}</button>
        <button className={styles.secondary} onClick={configure}>{exam ? t('examOverview') : t('configure')}</button>
      </div>
      <h3>{t('review')}</h3>
      <ol className={styles.review}>
        {result.run.questions.map((item, index) => <li key={item.id}>
          <h4 lang="ru">{item.prompt}</h4>
          <QuestionSourceBadge question={item} />
          <AnswerFeedback question={item} answer={result.run.answers[index]} />
        </li>)}
      </ol>
    </section>
}
