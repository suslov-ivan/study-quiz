import { Link } from 'react-router-dom'
import type { Attempt } from '#entities/attempt'
import type { Lecture } from '#entities/lecture'
import { useI18n } from '#shared/i18n'
import { lecturePath } from '#shared/routes'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './CatalogPage.module.scss'

type Props = {
  subjectId: string
  lecture: Lecture
  lastAttempt?: Attempt
  showTopic: boolean
}

export function LectureCard({ subjectId, lecture, lastAttempt, showTopic }: Readonly<Props>) {
  const { locale, t, questionCount, percent } = useI18n()
  const labels = locale === 'en' && lecture.english ? lecture.english : lecture
  const language = labels === lecture ? 'ru' : 'en'

  return (
    <li>
      <Link className={styles.lectureCard} to={lecturePath(subjectId, lecture.id)}>
        <span className={lastAttempt ? styles.done : styles.todo}>
          <Icon name={lastAttempt ? 'check' : 'book'} width="19" height="19" />
        </span>
        <div className={styles.lectureTitle}>
          {lecture.demo && <span className={pageStyles.badge}>{t('demo')}</span>}
          <h4 lang={language}>{labels.title}</h4>
          {showTopic && labels.topic && <p lang={language}>{labels.topic}</p>}
        </div>
        <span className={styles.questionCount}>{questionCount(lecture.questions.length)}</span>
        <span className={styles.result} data-attempted={Boolean(lastAttempt)}>
          {lastAttempt ? (
            <>
              <strong>{percent(lastAttempt.score / lastAttempt.total)}</strong>
              <small>{t('latestResult')}</small>
            </>
          ) : (
            t('notAttempted')
          )}
        </span>
        <Icon name="chevron" className={styles.lectureArrow} width="18" height="18" />
      </Link>
    </li>
  )
}
