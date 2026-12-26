import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { questionExplanation } from '#entities/lecture'
import type { Question } from '#entities/lecture'
import { QuestionSourceBadge, RichContent, RichAnswer } from '#entities/lecture/ui'
import { useI18n } from '#shared/i18n'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './StudyBank.module.scss'

function CardChoices({ question }: Readonly<{ question: Question }>) {
  if (question.type === 'text') {
    return null
  }
  if (question.type === 'placement') {
    return (
      <div className={styles.matching} lang="ru">
        <ul>
          {question.zones.map((zone) => (
            <li key={zone.id}>
              <RichContent parts={zone.parts} fallback={zone.label} />
            </li>
          ))}
        </ul>
        <ul>
          {question.items.map((item) => (
            <li key={item.id}>
              {item.image && (
                <img className={styles.figure} src={import.meta.env.BASE_URL + item.image} alt="" />
              )}
              <RichContent parts={item.parts} fallback={item.label} />
            </li>
          ))}
        </ul>
      </div>
    )
  }
  if (question.type === 'strike') {
    return (
      <p lang="ru">
        <RichContent fallback={question.options.map((option) => option.label).join(' ')} />
      </p>
    )
  }
  if (question.type === 'matching') {
    return (
      <div className={styles.matching} lang="ru">
        {question.figure && (
          <img
            className={styles.figure}
            src={import.meta.env.BASE_URL + question.figure}
            alt={question.figureAlt}
          />
        )}
        <ul>
          {question.pairs.map((pair) => (
            <li key={pair.label}>
              <RichContent fallback={pair.label} />
            </li>
          ))}
        </ul>
        {question.choices && (
          <ul>
            {question.choices.map((choice) => (
              <li key={choice.id}>
                <RichContent parts={choice.parts} fallback={choice.label} />
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }
  return (
    <ul className={styles.options} lang="ru">
      {question.options.map((option) => (
        <li key={option.id}>
          <RichContent parts={option.parts} fallback={option.label} />
        </li>
      ))}
    </ul>
  )
}

export function Flashcards({
  questions,
  active,
}: Readonly<{ questions: Question[]; active: boolean }>) {
  const { t, number } = useI18n()
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(false)
  const [jump, setJump] = useState('1')
  const heading = useRef<HTMLHeadingElement>(null)
  const answerId = useId()
  const question = questions[index]

  useEffect(() => {
    setJump(String(index + 1))
    if (active) {
      heading.current?.focus()
    }
  }, [active, index])

  const goTo = useCallback(
    (next: number) => {
      if (!Number.isInteger(next) || next < 0 || next >= questions.length || next === index) {
        return
      }
      setVisible(false)
      setIndex(next)
    },
    [index, questions.length],
  )

  useEffect(() => {
    if (!active) {
      return
    }
    const handler = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input,button,select,textarea,a,[contenteditable=true]'))
      ) {
        return
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        goTo(index + (event.key === 'ArrowLeft' ? -1 : 1))
      } else if (event.key === ' ') {
        event.preventDefault()
        setVisible((value) => !value)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [active, index, goTo])

  if (!question) {
    return <p>{t('noFlashcards')}</p>
  }
  const explanation = questionExplanation(question)
  return (
    <section className={styles.card} aria-label={t('flashcards')}>
      <div className={styles.topRow}>
        <p className={styles.progress}>
          {t('cardProgress', { current: index + 1, total: questions.length })}
        </p>
        <form
          className={styles.jump}
          onSubmit={(event) => {
            event.preventDefault()
            goTo(Number(jump) - 1)
          }}
        >
          <input
            type="number"
            min={1}
            max={questions.length}
            value={jump}
            onChange={(event) => setJump(event.target.value)}
            aria-label={t('jumpToCard')}
          />
          <button className={pageStyles.secondary} type="submit">
            {t('go')}
          </button>
        </form>
      </div>
      <progress
        className={styles.bar}
        value={index + 1}
        max={questions.length}
        aria-label={t('cardProgress', { current: index + 1, total: questions.length })}
      />
      <div className={styles.questionType}>{t(question.type)}</div>
      <h2 ref={heading} tabIndex={-1} lang="ru">
        <RichContent parts={question.promptParts} fallback={question.prompt} />
      </h2>
      <QuestionSourceBadge question={question} />
      {question.context && (
        <p className={styles.questionContext} lang="ru">
          <RichContent fallback={question.context} />
        </p>
      )}
      <CardChoices question={question} />
      <button
        className={styles.reveal}
        type="button"
        aria-controls={answerId}
        aria-expanded={visible}
        aria-keyshortcuts="Space"
        onClick={() => setVisible((value) => !value)}
      >
        <Icon name="eye" width="18" height="18" />
        {t(visible ? 'hideFlashcardAnswer' : 'showFlashcardAnswer')}
      </button>
      <div id={answerId} className={styles.answer} hidden={!visible}>
        {visible && (
          <>
            <h3>{t('keyAnswer')}</h3>
            <p lang="ru">
              <RichAnswer question={question} />
            </p>
            {explanation && (
              <>
                <h3>{t('flashcardExplanation')}</h3>
                <p lang="ru">
                  <RichContent fallback={explanation} />
                </p>
              </>
            )}
          </>
        )}
      </div>
      <div className={styles.pager}>
        <button
          className={pageStyles.secondary}
          type="button"
          aria-label={t('previousFlashcard')}
          aria-keyshortcuts="ArrowLeft"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
        >
          <Icon name="left" />
          <span>{t('previousFlashcard')}</span>
        </button>
        <span className={styles.pageNumber}>
          {number(index + 1)} / {number(questions.length)}
        </span>
        <button
          className={pageStyles.secondary}
          type="button"
          aria-label={t('nextFlashcard')}
          aria-keyshortcuts="ArrowRight"
          onClick={() => goTo(index + 1)}
          disabled={index === questions.length - 1}
        >
          <span>{t('nextFlashcard')}</span>
          <Icon name="arrow" />
        </button>
      </div>
    </section>
  )
}
