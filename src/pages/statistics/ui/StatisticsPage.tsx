import { Link } from 'react-router-dom'
import { readHistory, summarizeAttempts } from '#entities/attempt'
import type { Attempt } from '#entities/attempt'
import { sectionHistoryKey } from '#entities/lecture'
import { examVariantHistoryKey, subjectHistoryKey, topicHistoryKey } from '#entities/subject'
import type { ExamRules, ExamWeights, Subject } from '#entities/subject'
import { examAttemptGrade } from '#features/take-quiz'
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
  const examKey = subjectHistoryKey(subject.id, 'exam')
  const examEntries = rules
    ? [
        {
          key: examKey,
          title: t(subject.fixedExams.length ? 'examClassic' : 'examTitle'),
          rules,
          weights: undefined,
        },
        ...subject.fixedExams.map((variant) => ({
          key: examVariantHistoryKey(examKey, variant.id),
          title: locale === 'en' && variant.englishTitle ? variant.englishTitle : variant.title,
          rules: variant.rules,
          weights: variant.weights,
        })),
      ].map((entry) => ({
        ...entry,
        attempts: readHistory(entry.key).filter(
          (attempt) => attempt.mode === 'exam' && attempt.total === entry.rules.questions,
        ),
      }))
    : []
  const overall = summarizeAttempts([
    ...allEntries.flatMap((item) => item.attempts),
    ...topicEntries.flatMap((item) => item.attempts),
    ...sectionEntries.flatMap((item) => item.attempts),
    ...examEntries.flatMap((item) => item.attempts),
  ])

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
          {examEntries.map((entry) => (
            <ExamStatistics key={entry.key} entry={entry} href={examPath(subject.id)} />
          ))}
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

type ExamEntry = {
  title: string
  rules: ExamRules
  weights?: ExamWeights
  attempts: Attempt[]
}

function ExamStatistics({ entry, href }: Readonly<{ entry: ExamEntry; href: string }>) {
  const { t, number } = useI18n()
  const { title, rules, weights, attempts } = entry
  const grades = attempts.map((attempt) => examAttemptGrade(attempt, rules, weights))
  const [latest] = grades
  const best = Math.max(...grades.map((grade) => grade.points))
  const passed = grades.filter((grade) => grade.passed).length
  const examPoints = (points: number) => t('examPoints', { score: points, max: rules.maxScore })
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      {latest ? (
        <dl className={styles.details}>
          <div>
            <dt>{t('examAttempts')}</dt>
            <dd>{number(attempts.length)}</dd>
          </div>
          <div>
            <dt>{t('examPassed')}</dt>
            <dd>{number(passed)}</dd>
          </div>
          <div>
            <dt>{t('latestResult')}</dt>
            <dd>{examPoints(latest.points)}</dd>
          </div>
          <div>
            <dt>{t('bestResult')}</dt>
            <dd>{examPoints(best)}</dd>
          </div>
        </dl>
      ) : (
        <p>{t('noExamAttempts')}</p>
      )}
      <p>
        <Link to={href}>{t('goToExam')}</Link>
      </p>
    </section>
  )
}
