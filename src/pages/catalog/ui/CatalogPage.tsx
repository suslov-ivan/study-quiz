import { useI18n } from '#shared/i18n'
import { Link } from 'react-router-dom'
import { readHistory } from '#entities/attempt'
import { topicHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { examPath, homePath, lecturePath, sectionPath, trainingPath } from '#shared/routes'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './CatalogPage.module.scss'

export function CatalogPage({ subject }: { subject: Subject }) {
  const { locale, t, number, questionCount } = useI18n()
  return <>
    <div className={pageStyles.intro}>
      <Link className={pageStyles.back} to={homePath}>{t('backToSubjects')}</Link>
      <h1>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</h1>
      <p>{t('catalogIntro')}</p>
      {locale === 'en' && <p>{t('contentLanguage')}</p>}
    </div>
    <Link className={styles.examCard} to={trainingPath(subject.id)}>
      <div><h2>{t('subjectTraining')}</h2><p>{t('subjectTrainingDescription')}</p></div>
      <span className={styles.examArrow} aria-hidden="true">→</span>
    </Link>
    {subject.exam && <Link className={styles.examCard} to={examPath(subject.id)}>
      <div><h2>{t('examTitle')}</h2><p>{t('examDescription')}</p></div>
      <span className={styles.examArrow} aria-hidden="true">↗</span>
    </Link>}
    {subject.groups.map(({ id, title, englishTitle, lectures: topics }) => <section key={id ?? title} className={styles.section}>
      {title && <div className={styles.sectionHeader}>
        <h2>{locale === 'en' && englishTitle ? englishTitle : title}</h2>
        {id && <Link className={styles.sectionLink} to={sectionPath(subject.id, id)}
          aria-label={t('sectionQuizFor', { title })}>{t('sectionQuiz')}</Link>}
      </div>}
      <ul className={styles.catalog}>
        {topics.map(lecture => {
          const [last] = readHistory(topicHistoryKey(subject.id, lecture.id))
          const labels = locale === 'en' && lecture.english ? lecture.english : lecture
          const labelLanguage = labels === lecture ? 'ru' : 'en'
          return <li key={lecture.id}>
            <Link className={styles.lectureCard} to={lecturePath(subject.id, lecture.id)}>
              <div>
                {lecture.demo && <span className={pageStyles.badge}>{t('demo')}</span>}
                <h3 lang={labelLanguage}>{labels.title}</h3>
                {!id && labels.topic && <p lang={labelLanguage}>{labels.topic}</p>}
              </div>
              <div className={styles.footer}>
                <div>
                  <span>{questionCount(lecture.questions.length)}</span>
                  {last && <small>{t('latestResult')} {number(last.score)} / {number(last.total)}</small>}
                </div>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </div>
            </Link>
          </li>
        })}
      </ul>
    </section>)}
  </>
}
