import { useI18n } from '#shared/i18n'
import pageStyles from '#shared/ui/page.module.scss'
import type { Question } from '../model/types.ts'

export function QuestionSourceBadge({ question }: { question: Question }) {
  const { t } = useI18n()
  const message =
    question.source === 'practice'
      ? 'practiceQuestion'
      : question.source === 'adapted-test'
        ? 'adaptedQuestion'
        : question.outsideControlTest
          ? 'outsideControlTest'
          : undefined
  return message ? <span className={pageStyles.badge}>{t(message)}</span> : null
}
