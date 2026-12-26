import { useI18n } from '#shared/i18n'
import { Link } from 'react-router-dom'
import { subjectHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { TakeQuiz } from '#features/take-quiz'
import { subjectPath } from '#shared/routes'
import { NotFoundPage } from '#pages/not-found'
import pageStyles from '#shared/ui/page.module.scss'

export function ExamPage({ subject }: Readonly<{ subject: Subject }>) {
  const { locale, t } = useI18n()
  if (!subject.exam) {
    return <NotFoundPage />
  }
  const subjectTitle =
    locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title
  return (
    <TakeQuiz
      lectures={subject.lectures}
      rules={subject.exam}
      fixedExams={subject.fixedExams}
      historyKey={subjectHistoryKey(subject.id, 'exam')}
      subjectTitle={subjectTitle}
      overview={
        <>
          <Link className={pageStyles.back} to={subjectPath(subject.id)}>
            {t('backToLectures')}
          </Link>
          <div className={pageStyles.intro}>
            <h1>{t('examTitle')}</h1>
            <p>{subjectTitle}</p>
          </div>
        </>
      }
    />
  )
}
