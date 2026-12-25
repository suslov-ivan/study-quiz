import { Link, useSearchParams } from 'react-router-dom'
import type { Lecture } from '#entities/lecture'
import { TakeQuiz } from '#features/take-quiz'
import { useI18n } from '#shared/i18n'
import { Flashcards } from './Flashcards.tsx'
import { Icon } from '#shared/ui/Icon.tsx'
import styles from './StudyBank.module.scss'

export function StudyBank({ bank }: Readonly<{ bank: Pick<Lecture, 'id' | 'questions'> }>) {
  const { t } = useI18n()
  const [params] = useSearchParams()
  if (!bank.questions.length) {
    return (
      <section className={styles.card}>
        <p className={styles.empty}>{t('noQuestionsYet')}</p>
      </section>
    )
  }
  const showingCards = params.get('mode') === 'cards'
  const quizParams = new URLSearchParams(params)
  quizParams.delete('mode')
  const cardParams = new URLSearchParams(quizParams)
  cardParams.set('mode', 'cards')

  return (
    <>
      <nav className={styles.modes} aria-label={t('studyMode')}>
        <Link
          to={{ search: quizParams.toString() }}
          aria-current={showingCards ? undefined : 'page'}
        >
          <Icon name="list" width="18" height="18" />
          {t('quizMode')}
        </Link>
        <Link
          to={{ search: cardParams.toString() }}
          aria-current={showingCards ? 'page' : undefined}
        >
          <Icon name="layers" width="18" height="18" />
          {t('flashcards')}
        </Link>
      </nav>
      <div hidden={showingCards}>
        <TakeQuiz bank={bank} />
      </div>
      <div hidden={!showingCards}>
        <Flashcards questions={bank.questions} active={showingCards} />
      </div>
    </>
  )
}
