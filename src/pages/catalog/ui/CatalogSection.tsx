import { Link } from 'react-router-dom'
import { useI18n } from '#shared/i18n'
import { sectionPath } from '#shared/routes'
import { Icon } from '#shared/ui/Icon.tsx'
import type { CatalogGroup, TopicHistories } from '../model/catalog.ts'
import { LectureCard } from './LectureCard.tsx'
import styles from './CatalogPage.module.scss'

type Props = {
  subjectId: string
  group: CatalogGroup
  histories: TopicHistories
}

export function CatalogSection({ subjectId, group, histories }: Readonly<Props>) {
  const { locale, t } = useI18n()
  const { id, title, englishTitle, hasQuestions, lectures } = group

  return (
    <section className={styles.section}>
      {title && (
        <div className={styles.sectionHeader}>
          <h3>{locale === 'en' && englishTitle ? englishTitle : title}</h3>
          {id && hasQuestions && (
            <Link
              className={styles.sectionLink}
              to={sectionPath(subjectId, id)}
              aria-label={t('sectionQuizFor', { title })}
            >
              {t('sectionQuiz')} <Icon name="arrow" width="16" height="16" />
            </Link>
          )}
        </div>
      )}
      <ul className={styles.catalog}>
        {lectures.map((lecture) => (
          <LectureCard
            key={lecture.id}
            subjectId={subjectId}
            lecture={lecture}
            lastAttempt={histories.get(lecture.id)?.[0]}
            showTopic={!id}
          />
        ))}
      </ul>
    </section>
  )
}
