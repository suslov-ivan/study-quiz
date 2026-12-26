import { useId, useState } from 'react'
import { summarizeAttempts } from '#entities/attempt'
import type { Attempt } from '#entities/attempt'
import type { Question } from '#entities/lecture'
import { QuestionSourceBadge, RichContent, SavedMistakeFeedback } from '#entities/lecture/ui'
import { useI18n } from '#shared/i18n'
import { keyedItems } from '#shared/lib/keyedItems'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './TrainingHistory.module.scss'

type Props = {
  attempts: readonly Attempt[]
  questions: readonly Question[]
  retry: (attempt: Attempt) => void
}

const recentCount = 3

export function TrainingHistory({ attempts, questions, retry }: Readonly<Props>) {
  const { locale, t, number, percent } = useI18n()
  const headingId = useId()
  const [openAttempt, setOpenAttempt] = useState<string>()
  const { count, latest, best } = summarizeAttempts(attempts)
  const questionById = new Map(questions.map((question) => [question.id, question]))
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
  const entries = keyedItems(attempts, (attempt) => JSON.stringify(attempt)).map(
    (entry, index) => ({ ...entry, reviewId: headingId + '-review-' + index }),
  )
  const olderCount = Math.max(0, count - recentCount)

  function renderRow({ item: attempt, key, reviewId }: (typeof entries)[number]) {
    const mistakes = new Map(
      attempt.missed.map((id, index) => [id, attempt.missedAnswers?.[index]]),
    )
    const available = [...mistakes.keys()].filter((id) => questionById.has(id)).length
    const expanded = openAttempt === key
    const date = attempt.completedAt && dateTime.format(new Date(attempt.completedAt))
    return (
      <li className={styles.attempt} key={key}>
        <div className={styles.attemptRow}>
          <div className={styles.attemptText}>
            <strong>{t('correctInAttempt', { score: attempt.score, total: attempt.total })}</strong>
            {date ? (
              <time dateTime={attempt.completedAt}>{date}</time>
            ) : (
              <span>{t('undatedAttempt')}</span>
            )}
          </div>
          <span className={styles.accuracy}>{percent(attempt.score / attempt.total)}</span>
          {mistakes.size > 0 && (
            <div className={styles.attemptActions}>
              <button
                className={pageStyles.secondary}
                type="button"
                aria-expanded={expanded}
                aria-controls={reviewId}
                onClick={() => setOpenAttempt(expanded ? undefined : key)}
              >
                {t(expanded ? 'hideAttemptMistakes' : 'showAttemptMistakes')}
              </button>
              {available > 0 && (
                <button
                  className={pageStyles.secondary}
                  type="button"
                  onClick={() => retry(attempt)}
                >
                  {t('retryAttempt', { count: available })}
                </button>
              )}
            </div>
          )}
        </div>
        {mistakes.size > 0 && (
          <div id={reviewId} hidden={!expanded}>
            {expanded && (
              <>
                {available < mistakes.size && (
                  <p className={styles.unavailable}>
                    {t('pastQuestionsUnavailable', { count: mistakes.size - available })}
                  </p>
                )}
                {available > 0 && (
                  <ol className={styles.mistakes}>
                    {[...mistakes].map(([id, answer]) => {
                      const question = questionById.get(id)
                      return (
                        question && (
                          <li key={id}>
                            <h3 lang="ru">
                              <RichContent
                                parts={question.promptParts}
                                fallback={question.prompt}
                              />
                            </h3>
                            <QuestionSourceBadge question={question} />
                            {question.context && (
                              <p lang="ru">
                                <RichContent fallback={question.context} />
                              </p>
                            )}
                            {question.type === 'strike' && (
                              <p lang="ru">
                                <RichContent
                                  fallback={question.options
                                    .map((option) => option.label)
                                    .join(' ')}
                                />
                              </p>
                            )}
                            {question.type === 'matching' && question.figure && (
                              <img
                                className={styles.figure}
                                src={import.meta.env.BASE_URL + question.figure}
                                alt={question.figureAlt}
                              />
                            )}
                            <SavedMistakeFeedback question={question} answer={answer} />
                          </li>
                        )
                      )
                    })}
                  </ol>
                )}
              </>
            )}
          </div>
        )}
      </li>
    )
  }

  return (
    <section className={styles.history} aria-labelledby={headingId}>
      <h2 id={headingId}>{t('history')}</h2>
      {latest && best ? (
        <>
          <dl className={styles.metrics}>
            <div>
              <dt>{t('latestResult')}</dt>
              <dd>{percent(latest.score / latest.total)}</dd>
            </div>
            <div>
              <dt>{t('bestResult')}</dt>
              <dd>{percent(best.score / best.total)}</dd>
            </div>
            <div>
              <dt>{t('attemptCount')}</dt>
              <dd>{number(count)}</dd>
            </div>
          </dl>
          <ul className={styles.attempts}>{entries.slice(0, recentCount).map(renderRow)}</ul>
          {olderCount > 0 && (
            <details className={styles.older}>
              <summary>{t('olderAttempts', { count: olderCount })}</summary>
              <ul className={styles.attempts}>{entries.slice(recentCount).map(renderRow)}</ul>
            </details>
          )}
        </>
      ) : (
        <p className={styles.empty}>{t('trainingHistoryEmpty')}</p>
      )}
    </section>
  )
}
