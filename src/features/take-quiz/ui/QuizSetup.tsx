import { useI18n } from '#shared/i18n'
import type { Question } from '#entities/lecture'
import choiceStyles from '#shared/ui/choice.module.scss'
import styles from './TakeQuiz.module.scss'

const questionTypes: Question['type'][] = ['single', 'multiple', 'text', 'matching']

type Props = {
  availableTypes: Question['type'][]
  selectedTypes: Question['type'][]
  toggleType: (type: Question['type']) => void
  availableCount: number
  limit: number
  setLimit: (limit: number) => void
  shuffleQuestions: boolean
  setShuffleQuestions: (value: boolean) => void
  shuffleOptions: boolean
  setShuffleOptions: (value: boolean) => void
  start: () => void
  retryLast?: () => void
}

export function QuizSetup(props: Props) {
  const { t, number } = useI18n()
  const { availableTypes, selectedTypes, toggleType, availableCount, limit, setLimit,
    shuffleQuestions, setShuffleQuestions, shuffleOptions, setShuffleOptions, start, retryLast } = props

  return <section className={styles.panel}>
    <h2>{t('quizSettings')}</h2>
    <fieldset className={choiceStyles.answers}>
      <legend>{t('questionTypes')}</legend>
      <div className={styles.typeOptions}>
        {questionTypes.filter(type => availableTypes.includes(type)).map(type =>
          <label key={type} className={styles.toggle}>
            <input type="checkbox" checked={selectedTypes.includes(type)} onChange={() => toggleType(type)} />
            {t(type)}
          </label>,
        )}
      </div>
    </fieldset>
    <label className={styles.count}>
      {t('questionLimit')}
      <select value={limit} disabled={!availableCount} onChange={event => setLimit(Number(event.target.value))}>
        <option value={0}>{t('allQuestions', { count: availableCount })}</option>
        {Array.from({ length: Math.max(0, availableCount - 1) }, (_, index) => index + 1)
          .map(count => <option value={count} key={count}>{number(count)}</option>)}
      </select>
    </label>
    <label className={styles.toggle}>
      <input type="checkbox" checked={shuffleQuestions} onChange={event => setShuffleQuestions(event.target.checked)} />
      {t('shuffleQuestions')}
    </label>
    <label className={styles.toggle}>
      <input type="checkbox" checked={shuffleOptions} onChange={event => setShuffleOptions(event.target.checked)} />
      {t('shuffleOptions')}
    </label>
    <div className={styles.actions}>
      <button disabled={!availableCount} onClick={start}>{t('startQuiz')}</button>
      {retryLast && <button className={styles.secondary} onClick={retryLast}>{t('retryLast')}</button>}
    </div>
  </section>
}
