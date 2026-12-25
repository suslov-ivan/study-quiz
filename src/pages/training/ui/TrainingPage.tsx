import { Link } from 'react-router-dom'
import { sectionQuestions } from '#entities/lecture'
import { subjectHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { useI18n } from '#shared/i18n'
import { subjectPath } from '#shared/routes'
import pageStyles from '#shared/ui/page.module.scss'
import { StudyBank } from '#widgets/study-bank'

export function TrainingPage({ subject }: Readonly<{ subject: Subject }>) {
  const { t, questionCount } = useI18n()
  const bank = {
    id: subjectHistoryKey(subject.id, 'all'),
    questions: sectionQuestions(subject.lectures),
  }
  return (
    <div className={pageStyles.narrow}>
      <Link className={pageStyles.back} to={subjectPath(subject.id)}>
        {t('backToLectures')}
      </Link>
      <div className={pageStyles.intro}>
        <h1>{t('subjectTraining')}</h1>
        <p>{questionCount(bank.questions.length)}</p>
      </div>
      <StudyBank key={bank.id} bank={bank} />
    </div>
  )
}
