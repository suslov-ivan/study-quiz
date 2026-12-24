import { useI18n } from '#shared/i18n'
import pageStyles from '#shared/ui/page.module.scss'
import type { Question } from '../model/types.ts'

export function QuestionSourceBadge({ question }: { question: Question }) {
  const { t } = useI18n()
  return question.outsideControlTest
    ? <span className={pageStyles.badge}>{t('outsideControlTest')}</span>
    : null
}
