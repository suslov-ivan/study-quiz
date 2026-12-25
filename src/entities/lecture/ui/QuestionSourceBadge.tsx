import { useI18n } from '#shared/i18n'
import pageStyles from '#shared/ui/page.module.scss'
import type { Question } from '../model/types.ts'

function sourceMessage(question: Question) {
  if (question.source === 'practice') {
    return 'practiceQuestion'
  }
  if (question.source === 'adapted-test') {
    return 'adaptedQuestion'
  }
  return question.outsideControlTest ? 'outsideControlTest' : undefined
}

export function QuestionSourceBadge({ question }: Readonly<{ question: Question }>) {
  const { t } = useI18n()
  const message = sourceMessage(question)
  return message ? <span className={pageStyles.badge}>{t(message)}</span> : null
}
