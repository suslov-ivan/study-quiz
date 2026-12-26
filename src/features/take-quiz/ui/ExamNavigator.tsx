import { useI18n } from '#shared/i18n'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import { nextIncompleteQuestion } from '../model/examSession.ts'
import type { examProgress } from '../model/examSession.ts'
import styles from './ExamQuestion.module.scss'

const captions = {
  answered: 'examAnswered',
  partial: 'examPartial',
  unanswered: 'examUnanswered',
} as const

const shortCaptions = {
  answered: 'examAnsweredShort',
  partial: 'examPartialShort',
  unanswered: 'examUnanswered',
} as const

type Props = {
  progress: ReturnType<typeof examProgress>
  current: number
  goTo: (index: number) => void
  finish: () => void
}

export function ExamProgress({ answered, total }: Readonly<{ answered: number; total: number }>) {
  const { t, number } = useI18n()
  const label = t('examAnsweredProgress', { answered, total })
  return (
    <div className={styles.progress}>
      <div className={styles.progressLabel}>
        <span>{t('examCompletedLabel')}</span>
        <strong>
          {number(answered)} / {number(total)}
        </strong>
      </div>
      <progress aria-label={label} value={answered} max={total} />
    </div>
  )
}

export function ExamNavigator({ progress, current, goTo, finish }: Readonly<Props>) {
  const { t, number } = useI18n()
  const { statuses, answered, partial, unanswered } = progress
  const counts = { answered, partial, unanswered }
  const incomplete = nextIncompleteQuestion(statuses, current)
  return (
    <div className={styles.navigator}>
      <nav className={styles.questionGrid} aria-label={t('examNavigation')}>
        {statuses.map(({ id, status }, index) => (
          <button
            type="button"
            key={id}
            className={styles.questionNumber}
            data-status={status}
            aria-current={current === index ? 'step' : undefined}
            aria-label={t('examQuestionStatus', {
              number: index + 1,
              status: t(captions[status]),
            })}
            onClick={() => goTo(index)}
          >
            {number(index + 1)}
          </button>
        ))}
      </nav>
      <dl className={styles.legend}>
        {(['answered', 'partial', 'unanswered'] as const).map((status) => (
          <div key={status} className={styles.legendItem}>
            <dt>
              <span className={styles.statusSample} data-status={status} aria-hidden="true" />
              {t(shortCaptions[status])}
            </dt>
            <dd>{number(counts[status])}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.navigatorActions}>
        <button
          type="button"
          className={styles.reviewButton}
          disabled={incomplete === undefined}
          onClick={() => {
            if (incomplete !== undefined) {
              goTo(incomplete)
            }
          }}
        >
          {t('examNextIncomplete')}
          <Icon name="chevron" width="16" height="16" />
        </button>
        <button type="button" className={pageStyles.secondary} onClick={finish}>
          {t('finishExam')}
        </button>
      </div>
    </div>
  )
}
