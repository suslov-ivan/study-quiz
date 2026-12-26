import { useI18n } from '#shared/i18n'
import { useState } from 'react'
import type { Ref } from 'react'
import type { Attempt } from '#entities/attempt'
import { AnswerFeedback, QuestionSourceBadge, RichContent } from '#entities/lecture/ui'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import type { Result } from '../model/session.ts'
import type { ExamRules, ExamWeights } from '#entities/subject'
import { examAttemptGrade } from '../model/exam.ts'
import styles from './TakeQuiz.module.scss'

type Props = {
  rules?: ExamRules
  weights?: ExamWeights
  result: Result
  heading: Ref<HTMLHeadingElement>
  retry?: (attempt: Attempt) => void
  restart: () => void
  configure: () => void
}

export function QuizResult({
  result,
  heading,
  retry,
  restart,
  configure,
  rules,
  weights,
}: Readonly<Props>) {
  const { t, number, percent } = useI18n()
  const { attempt, run } = result
  const exam = run.mode === 'exam'
  const grade = exam && rules ? examAttemptGrade(attempt, rules, weights) : undefined
  const missed = new Set(attempt.missed)
  const [errorsOnly, setErrorsOnly] = useState(missed.size > 0)
  const skipped = run.answers.filter((answer) => answer === null).length
  const entries = run.questions
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !errorsOnly || missed.has(item.id))
  return (
    <>
      <section className={styles.panel}>
        <h2 ref={heading} tabIndex={-1}>
          {t('result')}
        </h2>
        <div className={styles.resultSummary}>
          <div
            className={styles.scoreCircle}
            style={
              { '--ratio': (attempt.score / attempt.total) * 100 + '%' } as React.CSSProperties
            }
          >
            <div>
              <strong>{percent(attempt.score / attempt.total)}</strong>
              <span>
                {number(attempt.score)} / {number(attempt.total)}
              </span>
            </div>
          </div>
          <div className={styles.resultDetails}>
            {grade && rules && (
              <p className={grade.passed ? styles.successText : styles.errorText}>
                <strong>{t('examPoints', { score: grade.points, max: rules.maxScore })}</strong> ·{' '}
                {t(grade.passed ? 'passed' : 'failed')}
              </p>
            )}
            {grade?.rawPoints !== undefined && grade.rawMax !== undefined && (
              <p className={styles.hint}>
                {t('rawExamPoints', { score: grade.rawPoints, max: grade.rawMax })}
              </p>
            )}
            <dl>
              <div>
                <dt>{t('correctCount')}</dt>
                <dd className={styles.successText}>{number(attempt.score)}</dd>
              </div>
              <div>
                <dt>{t('mistakesCount')}</dt>
                <dd className={styles.errorText}>{number(missed.size - skipped)}</dd>
              </div>
              <div>
                <dt>{t('skippedCount')}</dt>
                <dd>{number(skipped)}</dd>
              </div>
            </dl>
          </div>
        </div>
        {!result.saved && (
          <p className={styles.hint}>
            <output>{t('historyUnavailable')}</output>
          </p>
        )}
        <div className={styles.actions}>
          {retry && missed.size > 0 && (
            <button className={pageStyles.primary} onClick={() => retry(attempt)}>
              {t('retryMistakes')}
            </button>
          )}
          <button
            className={retry && missed.size ? pageStyles.secondary : pageStyles.primary}
            onClick={restart}
          >
            {t('restart')}
          </button>
          <button className={pageStyles.secondary} onClick={configure}>
            {exam ? t('examOverview') : t('configure')}
          </button>
        </div>
      </section>
      <section className={styles.reviewSection}>
        <div className={styles.reviewHeader}>
          <h3>{t('review')}</h3>
          <div className={styles.presets}>
            <button aria-pressed={!errorsOnly} onClick={() => setErrorsOnly(false)}>
              {t('allAnswers')} ({number(attempt.total)})
            </button>
            <button aria-pressed={errorsOnly} onClick={() => setErrorsOnly(true)}>
              {t('onlyMistakes')} ({number(missed.size)})
            </button>
          </div>
        </div>
        {entries.length ? (
          <ol className={styles.review}>
            {entries.map(({ item, index }) => (
              <li key={item.id} value={index + 1}>
                <div className={styles.reviewQuestion}>
                  <span className={missed.has(item.id) ? styles.errorText : styles.successText}>
                    <Icon name={missed.has(item.id) ? 'close' : 'check'} width="18" height="18" />
                  </span>
                  <h4 lang="ru">
                    {number(index + 1)}.{' '}
                    <RichContent parts={item.promptParts} fallback={item.prompt} />
                  </h4>
                </div>
                {weights && (
                  <p className={styles.hint}>
                    {weights[item.id] === 0
                      ? t('ungradedQuestion')
                      : t('rawExamPoints', {
                          score: missed.has(item.id) ? 0 : weights[item.id],
                          max: weights[item.id],
                        })}
                  </p>
                )}
                <QuestionSourceBadge question={item} />
                {item.context && (
                  <p className={styles.questionContext} lang="ru">
                    <RichContent fallback={item.context} />
                  </p>
                )}
                {item.type === 'strike' && (
                  <p className={styles.questionContext} lang="ru">
                    <RichContent fallback={item.options.map((option) => option.label).join(' ')} />
                  </p>
                )}
                <AnswerFeedback question={item} answer={run.answers[index]} />
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.noMistakes}>{t('noMistakes')}</p>
        )}
      </section>
    </>
  )
}
