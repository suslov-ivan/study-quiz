import { Link } from 'react-router-dom'
import { subjects } from '#entities/subject/catalog'
import { topicHistoryKey } from '#entities/subject'
import { readHistory } from '#entities/attempt'
import { useI18n } from '#shared/i18n'
import { subjectPath, statisticsPath } from '#shared/routes'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './SubjectsPage.module.scss'

export function SubjectsPage() {
  const { locale, t, questionCount, number } = useI18n()
  const totalTopics = subjects.reduce((sum, subject) => sum + subject.lectures.length, 0)
  const totalQuestions = subjects.reduce(
    (sum, subject) =>
      sum + subject.lectures.reduce((n, lecture) => n + lecture.questions.length, 0),
    0,
  )
  return (
    <>
      <div className={styles.heading}>
        <div className={pageStyles.intro}>
          <h1>{t('mySubjects')}</h1>
          <p>{t('subjectsIntro')}</p>
        </div>
        <span className={styles.totals}>
          {t('topicsCount', { count: number(totalTopics) })} <span aria-hidden="true">·</span>{' '}
          {questionCount(totalQuestions)}
        </span>
      </div>
      {subjects.length ? (
        <ul className={styles.list}>
          {subjects.map((subject) => {
            const count = subject.lectures.reduce(
              (sum, lecture) => sum + lecture.questions.length,
              0,
            )
            const attempted = subject.lectures.filter(
              (lecture) => readHistory(topicHistoryKey(subject.id, lecture.id)).length > 0,
            ).length
            const ratio = subject.lectures.length ? attempted / subject.lectures.length : 0
            return (
              <li className={styles.card} key={subject.id}>
                <div className={styles.subject}>
                  <span className={styles.icon} data-icon={subject.icon ?? 'book'}>
                    <Icon name={subject.icon ?? 'book'} width="26" height="26" />
                  </span>
                  <div className={styles.title}>
                    <h2>
                      {locale === 'en' && subject.englishTitle
                        ? subject.englishTitle
                        : subject.title}
                    </h2>
                    <p>
                      {t('topicsCount', { count: number(subject.lectures.length) })} ·{' '}
                      {questionCount(count)}
                    </p>
                  </div>
                </div>
                <div className={styles.cardBody}>
                  {subject.lectures.length ? (
                    <>
                      <div className={styles.progressRow}>
                        <span>{t('topicsAttempted')}</span>
                        <strong>
                          {number(attempted)} / {number(subject.lectures.length)}
                        </strong>
                      </div>
                      <div
                        className={styles.track}
                        role="progressbar"
                        aria-label={t('topicsAttempted')}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(ratio * 100)}
                      >
                        <div style={{ width: ratio * 100 + '%' }} />
                      </div>
                    </>
                  ) : (
                    <p className={styles.emptyNote}>{t('noTopicsYet')}</p>
                  )}
                  <div className={styles.actions}>
                    <Link className={pageStyles.primary} to={subjectPath(subject.id)}>
                      {t(attempted ? 'continueStudy' : 'openSubject')}{' '}
                      <Icon name="arrow" width="18" height="18" />
                    </Link>
                    <Link className={pageStyles.secondary} to={statisticsPath(subject.id)}>
                      <Icon name="chart" width="18" height="18" />
                      {t('statistics')}
                    </Link>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <section className={styles.empty}>
          <Icon name="book" width="30" height="30" />
          <h2>{t('noSubjects')}</h2>
        </section>
      )}
    </>
  )
}
