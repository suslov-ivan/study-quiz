import { useI18n } from '#shared/i18n'
import type { Answer, Question } from '../model/types.ts'
import styles from './AnswerField.module.scss'

const instructions = { single: 'singleInstruction', multiple: 'multipleInstruction', text: 'textInstruction', matching: 'matchingInstruction' } as const
export function AnswerField({ question, answer, setAnswer, locked }: {
  question: Question; answer: Answer; setAnswer: (answer: Answer) => void; locked: boolean
}) {
  const { t, number, locale } = useI18n()
  const selected = Array.isArray(answer) ? answer : [answer]
  return <fieldset disabled={locked} className={styles.answers}>
    <legend>{t(instructions[question.type])}</legend>
    {question.type === 'matching' ? <>
      {question.figure && <img className={styles.figure} src={import.meta.env.BASE_URL + question.figure} alt={question.figureAlt} lang="ru" />}
      {question.pairs.map((pair, index) => <label key={pair.label} className={styles.matchingRow}>
        <span lang="ru">{pair.label}</span>
        <select aria-label={pair.label} lang="ru" value={Array.isArray(answer) ? answer[index] : ''} onChange={event => {
          const next = Array.isArray(answer) ? [...answer] : question.pairs.map(() => '')
          next[index] = event.target.value
          setAnswer(next)
        }}>
          <option value="" lang={locale}>{question.choices ? t('selectOption') : t('numberOption')}</option>
          {question.choices
            ? question.choices.map(choice => <option key={choice.id} value={choice.id}>{choice.label}</option>)
            : question.pairs.map((_, position) => <option key={position} value={position + 1}>{number(position + 1)}</option>)}
        </select>
      </label>)}
    </> : question.type === 'text'
      ? <input className={styles.text} aria-label={t('yourAnswer')} value={typeof answer === 'string' ? answer : ''}
          onChange={event => setAnswer(event.target.value)} autoComplete="off" />
      : question.options.map(option => <label key={option.id} className={styles.option}>
          <input type={question.type === 'single' ? 'radio' : 'checkbox'} name="answer"
            checked={selected.includes(option.id)} onChange={event => {
              if (question.type === 'single') setAnswer(option.id)
              else setAnswer(event.target.checked ? [...selected, option.id] : selected.filter(id => id !== option.id))
            }} />
          <span lang="ru">{option.label}</span>
        </label>)}
  </fieldset>
}
