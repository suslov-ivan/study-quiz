import { Link } from 'react-router-dom'
import { readHistory, summarizeAttempts } from '#entities/attempt'
import { sectionHistoryKey } from '#entities/lecture'
import { subjectHistoryKey, topicHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { examGrade } from '#features/take-quiz'
import { useI18n } from '#shared/i18n'
import { examPath, subjectPath, lecturePath, sectionPath, trainingPath } from '#shared/routes'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './StatisticsPage.module.scss'

export function StatisticsPage({ subject }: Readonly<{ subject: Subject }>) {
  const { locale, t, number, percent } = useI18n()
  const rules = subject.exam
  const topicEntries = subject.lectures.map((lecture) => {
    const english = locale === 'en' && lecture.english
    return {
      href: lecturePath(subject.id, lecture.id),
      title: english ? english.title : lecture.title,
      lang: english ? 'en' : 'ru',
      attempts: readHistory(topicHistoryKey(subject.id, lecture.id)),
    }
  })
  const sectionEntries = subject.groups.flatMap(({ id, title, englishTitle }) =>
    id
      ? [
          {
            href: sectionPath(subject.id, id),
            title: locale === 'en' && englishTitle ? englishTitle : title,
            lang: locale === 'en' && englishTitle ? 'en' : 'ru',
            attempts: readHistory(subjectHistoryKey(subject.id, sectionHistoryKey(id))),
          },
        ]
      : [],
  )
  const allEntries = [
    {
      href: trainingPath(subject.id),
      title: t('subjectTraining'),
      lang: locale,
      attempts: readHistory(subjectHistoryKey(subject.id, 'all')),
    },
  ]
  const trainingGroups = [
    { title: t('subjectProgress'), empty: t('noAttempts'), entries: allEntries },
    { title: t('sectionProgress'), empty: t('noSectionAttempts'), entries: sectionEntries },
    { title: t('lectureProgress'), empty: t('noLectureAttempts'), entries: topicEntries },
  ]
  const examAttempts = rules
    ? readHistory(subjectHistoryKey(subject.id, 'exam')).filter(
        (attempt) => attempt.mode === 'exam' && attempt.total === rules.questions,
      )
    : []
  const exam = summarizeAttempts(examAttempts)
  const overall = summarizeAttempts([
    ...allEntries.flatMap((item) => item.attempts),
    ...topicEntries.flatMap((item) => item.attempts),
    ...sectionEntries.flatMap((item) => item.attempts),
    ...examAttempts,
  ])
  const passed = examAttempts.filter(
    (attempt) => rules && examGrade(attempt.score, rules).passed,
  ).length
  const examPoints = (score: number) =>
    rules ? t('examPoints', { score: examGrade(score, rules).points, max: rules.maxScore }) : ''

  return (
    <>
      <div className={pageStyles.intro}>
        <Link className={pageStyles.back} to={subjectPath(subject.id)}>
          {t('backToLectures')}
        </Link>
        <h1>{t('statistics')}</h1>
        <p>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</p>
        <p>{t('statisticsScope')}</p>
      </div>
      <dl className={styles.metrics}>
        <div className={styles.panel}>
          <dt>{t('completedAttempts')}</dt>
          <dd>{number(overall.count)}</dd>
        </div>
        <div className={styles.panel}>
          <dt>{t('answeredQuestions')}</dt>
          <dd>{number(overall.answered)}</dd>
        </div>
        <div className={styles.panel}>
          <dt>{t('answerAccuracy')}</dt>
          <dd>{overall.accuracy === undefined ? '—' : percent(overall.accuracy)}</dd>
        </div>
      </dl>
      {!overall.count ? (
        <section className={styles.empty}>
          <h2>{t('noAttempts')}</h2>
          <Link className={pageStyles.primary} to={subjectPath(subject.id)}>
            {t('chooseLecture')}
          </Link>
        </section>
      ) : (
        <>
          {rules && (
            <section className={styles.panel}>
              <h2>{t('examTitle')}</h2>
              {exam.latest && exam.best ? (
                <dl className={styles.details}>
                  <div>
                    <dt>{t('examAttempts')}</dt>
                    <dd>{number(exam.count)}</dd>
                  </div>
                  <div>
                    <dt>{t('examPassed')}</dt>
                    <dd>{number(passed)}</dd>
                  </div>
                  <div>
                    <dt>{t('latestResult')}</dt>
                    <dd>{examPoints(exam.latest.score)}</dd>
                  </div>
                  <div>
                    <dt>{t('bestResult')}</dt>
                    <dd>{examPoints(exam.best.score)}</dd>
                  </div>
                </dl>
              ) : (
                <p>{t('noExamAttempts')}</p>
              )}
              <p>
                <Link to={examPath(subject.id)}>{t('goToExam')}</Link>
              </p>
            </section>
          )}
          {trainingGroups
            .filter((group) => group.entries.length)
            .map((group) => (
              <section className={styles.lectures} key={group.title}>
                <h2>{group.title}</h2>
                <ul className={styles.lectureList}>
                  {group.entries.map(({ href, title, lang, attempts }) => {
                    const summary = summarizeAttempts(attempts)
                    const bestRatio = summary.best && summary.best.score / summary.best.total
                    return (
                      <li className={styles.panel} key={href}>
                        <h3>
                          <Link to={href} lang={lang}>
                            {title}
                          </Link>
                        </h3>
                        {summary.latest && bestRatio !== undefined ? (
                          <>
                            <dl className={styles.details}>
                              <div>
                                <dt>{t('attemptCount')}</dt>
                                <dd>{number(summary.count)}</dd>
                              </div>
                              <div>
                                <dt>{t('latestResult')}</dt>
                                <dd>
                                  {number(summary.latest.score)} / {number(summary.latest.total)}
                                </dd>
                              </div>
                              <div>
                                <dt>{t('bestResult')}</dt>
                                <dd>{percent(bestRatio)}</dd>
                              </div>
                            </dl>
                            <meter
                              className={styles.meter}
                              min={0}
                              max={1}
                              value={bestRatio}
                              aria-label={t('bestResult')}
                            />
                          </>
                        ) : (
                          <p>{group.empty}</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
        </>
      )}
    </>
  )
}
