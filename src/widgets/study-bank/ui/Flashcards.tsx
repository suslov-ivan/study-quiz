import { useEffect, useId, useRef, useState } from 'react'
import { correctAnswer } from '#entities/lecture'
import type { Question } from '#entities/lecture'
import { QuestionSourceBadge } from '#entities/lecture/ui'
import { useI18n } from '#shared/i18n'
import styles from './StudyBank.module.scss'

function CardChoices({ question }: { question: Question }) {
  if (question.type === 'text') return null

  if (question.type === 'matching') return <div className={styles.matching} lang="ru">
    {question.figure && <img className={styles.figure} src={import.meta.env.BASE_URL + question.figure}
      alt={question.figureAlt} />}
    <ul>{question.pairs.map(pair => <li key={pair.label}>{pair.label}</li>)}</ul>
    {question.choices && <ul>{question.choices.map(choice => <li key={choice.id}>{choice.label}</li>)}</ul>}
  </div>

  return <ul className={styles.options} lang="ru">
    {question.options.map(option => <li key={option.id}>{option.label}</li>)}
  </ul>
}

export function Flashcards({ questions, active }: { questions: Question[]; active: boolean }) {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const answerId = useId()
  const question = questions[index]

  useEffect(() => {
    if (active) heading.current?.focus()
  }, [active, index])

  if (!question) return <p>{t('noFlashcards')}</p>

  function move(step: number) {
    setVisible(false)
    setIndex(current => Math.max(0, Math.min(current + step, questions.length - 1)))
  }

  return <section className={styles.card} aria-label={t('flashcards')}>
    <p className={styles.progress}>{t('cardProgress', { current: index + 1, total: questions.length })}</p>
    <h2 ref={heading} tabIndex={-1} lang="ru">{question.prompt}</h2>
    <QuestionSourceBadge question={question} />
    <CardChoices question={question} />
    <button className={styles.reveal} type="button" aria-controls={answerId} aria-expanded={visible}
      onClick={() => setVisible(value => !value)}>
      {t(visible ? 'hideFlashcardAnswer' : 'showFlashcardAnswer')}
    </button>
    <div id={answerId} className={styles.answer} hidden={!visible}>
      {visible && <>
        <h3>{t('keyAnswer')}</h3>
        <p lang="ru">{correctAnswer(question)}</p>
        {question.explanation && <>
          <h3>{t('flashcardExplanation')}</h3>
          <p lang="ru">{question.explanation}</p>
        </>}
      </>}
    </div>
    <div className={styles.pager}>
      <button type="button" onClick={() => move(-1)} disabled={index === 0}>{t('previousFlashcard')}</button>
      <button type="button" onClick={() => move(1)} disabled={index === questions.length - 1}>
        {t('nextFlashcard')}
      </button>
    </div>
  </section>
}
