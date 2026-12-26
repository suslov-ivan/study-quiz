import { useI18n } from '#shared/i18n'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { createTrainingBank, topicHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { subjectPath } from '#shared/routes'
import pageStyles from '#shared/ui/page.module.scss'
import { StudyBank } from '#widgets/study-bank'

export function LecturePage({
  subject,
  notFound,
}: Readonly<{ subject: Subject; notFound: ReactNode }>) {
  const { locale, t, questionCount } = useI18n()
  const { lectureId } = useParams()
  const lecture = subject.lectures.find((item) => item.id === lectureId)
  if (!lecture) {
    return notFound
  }
  const bank = createTrainingBank(
    topicHistoryKey(subject.id, lecture.id),
    [lecture],
    subject.fixedExams,
    'topic',
  )
  const labels = locale === 'en' && lecture.english ? lecture.english : lecture
  const labelLanguage = labels === lecture ? 'ru' : 'en'

  return (
    <div className={pageStyles.narrow}>
      <Link className={pageStyles.back} to={subjectPath(subject.id)}>
        {t('backToLectures')}
      </Link>
      <div className={pageStyles.intro}>
        {lecture.demo && <span className={pageStyles.badge}>{t('demo')}</span>}
        <h1 lang={labelLanguage}>{labels.title}</h1>
        {labels.topic && <p lang={labelLanguage}>{labels.topic}</p>}
        <p>{questionCount(lecture.questions.length)}</p>
      </div>
      <StudyBank key={bank.id} bank={bank} />
    </div>
  )
}
