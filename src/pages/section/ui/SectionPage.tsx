import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { sectionHistoryKey } from '#entities/lecture'
import { createTrainingBank, subjectHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { useI18n } from '#shared/i18n'
import { subjectPath } from '#shared/routes'
import pageStyles from '#shared/ui/page.module.scss'
import { StudyBank } from '#widgets/study-bank'

export function SectionPage({
  subject,
  notFound,
}: Readonly<{ subject: Subject; notFound: ReactNode }>) {
  const { locale, t, questionCount } = useI18n()
  const { sectionId } = useParams()
  const section = sectionId && subject.groups.find((group) => group.id === sectionId)
  if (!section || !sectionId) {
    return notFound
  }

  const bank = createTrainingBank(
    subjectHistoryKey(subject.id, sectionHistoryKey(sectionId)),
    section.lectures,
    subject.fixedExams,
  )

  return (
    <div className={pageStyles.narrow}>
      <Link className={pageStyles.back} to={subjectPath(subject.id)}>
        {t('backToLectures')}
      </Link>
      <div className={pageStyles.intro}>
        <h1>{locale === 'en' && section.englishTitle ? section.englishTitle : section.title}</h1>
        <p>{questionCount(bank.questions.length)}</p>
      </div>
      <StudyBank key={bank.id} bank={bank} />
    </div>
  )
}
