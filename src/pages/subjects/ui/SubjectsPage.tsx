import { Link } from 'react-router-dom'
import { subjects } from '#entities/subject/catalog'
import { useI18n } from '#shared/i18n'
import { subjectPath, statisticsPath } from '#shared/routes'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './SubjectsPage.module.scss'

export function SubjectsPage() {
  const { locale, t, questionCount, number } = useI18n()
  return <>
    <div className={pageStyles.intro}>
      <h1>{t('subjects')}</h1>
      <p>{t('subjectsIntro')}</p>
    </div>
    {subjects.length ? <ul className={styles.list}>
      {subjects.map(subject => <li className={styles.card} key={subject.id}>
        <Link className={styles.subject} to={subjectPath(subject.id)}>
          <div>
            <h2>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</h2>
            <p>{t('topicsCount', { count: number(subject.lectures.length) })} · {questionCount(subject.lectures.reduce((sum, lecture) => sum + lecture.questions.length, 0))}</p>
          </div>
          <span aria-hidden="true">→</span>
        </Link>
        <Link className={styles.stats} to={statisticsPath(subject.id)}>{t('statistics')}</Link>
      </li>)}
    </ul> : <p>{t('noSubjects')}</p>}
  </>
}
