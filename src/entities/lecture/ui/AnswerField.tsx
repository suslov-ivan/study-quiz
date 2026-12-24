import { useI18n } from '#shared/i18n'
import type { Answer, Question } from '../model/types.ts'
import { Icon } from '#shared/ui/Icon.tsx'
import { PlacementField } from './PlacementField.tsx'
import { RichContent } from './RichContent.tsx'
import styles from './AnswerField.module.scss'

const instructions = { single: 'singleInstruction', multiple: 'multipleInstruction', text: 'textInstruction', matching: 'matchingInstruction', placement: 'placementInstruction', strike: 'strikeInstruction', dropdown: 'dropdownInstruction' } as const
export function AnswerField({ question, answer, setAnswer, locked }: {
  question: Question; answer: Answer; setAnswer: (answer: Answer) => void; locked: boolean
}) {
  const { t, number, locale } = useI18n()
  const selected = Array.isArray(answer) ? answer : [answer]
  return <fieldset disabled={locked} className={styles.answers}>
    <legend>{t(instructions[question.type])}</legend>
    {question.type === 'placement' ? <PlacementField key={question.id} question={question} answer={answer} setAnswer={setAnswer} locked={locked}/> :
      question.type === 'strike' ? <div className={styles.fragments} lang="ru">
        {question.options.map(option => <button key={option.id} type="button" className={styles.fragment}
          aria-pressed={selected.includes(option.id)}
          data-state={locked ? option.id === question.correct ? 'correct' : selected.includes(option.id) ? 'incorrect' : undefined : undefined}
          onClick={() => setAnswer(selected.includes(option.id) ? '' : option.id)}>{option.label}</button>)}
      </div> : question.type === 'dropdown' ? <select className={styles.text} aria-label={t('yourAnswer')} lang="ru"
          value={typeof answer === 'string' ? answer : ''} onChange={event => setAnswer(event.target.value)}>
          <option value="" lang={locale}>{t('selectOption')}</option>
          {question.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select> : question.type === 'matching' ? <>
      {question.figure && <img className={styles.figure} src={import.meta.env.BASE_URL + question.figure} alt={question.figureAlt} lang="ru" />}
      {question.presentation === 'radio' && question.choices ? <div className={styles.matrixScroll}>
        <table className={styles.matrix}><thead><tr><th></th>{question.choices.map(choice => <th key={choice.id} scope="col">{choice.label}</th>)}</tr></thead>
          <tbody>{question.pairs.map((pair, index) => <tr key={pair.label}>
            <th scope="row" lang="ru">{pair.label}</th>
            {question.choices!.map(choice => <td key={choice.id} data-state={locked ? choice.id === pair.correct ? 'correct' : selected[index] === choice.id ? 'incorrect' : undefined : undefined}>
              <input type="radio" name={'matrix-' + index} aria-label={pair.label + ': ' + choice.label} checked={selected[index] === choice.id}
                onChange={() => { const next = question.pairs.map((_, i) => selected[i] ?? ''); next[index] = choice.id; setAnswer(next) }}/>
            </td>)}
          </tr>)}</tbody>
        </table>
      </div> : question.pairs.map((pair, index) => <label key={pair.label} className={styles.matchingRow}>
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
          onChange={event => setAnswer(event.target.value)} autoComplete="off" placeholder={t('textInstruction')} />
      : question.options.map(option => {
        const isKey = question.type === 'single'
          ? option.id === question.correct || question.alternatives?.includes(option.id)
          : question.correct.includes(option.id)
        const state = locked ? isKey ? 'correct' : selected.includes(option.id) ? 'incorrect' : undefined : undefined
        return <label key={option.id} className={styles.option} data-state={state}>
          <input type={question.type === 'single' ? 'radio' : 'checkbox'} name="answer"
            checked={selected.includes(option.id)} onChange={event => {
              if (question.type === 'single') setAnswer(option.id)
              else setAnswer(event.target.checked ? [...selected, option.id] : selected.filter(id => id !== option.id))
            }} />
          <span lang="ru"><RichContent parts={option.parts} fallback={option.label}/></span>
          {state && <Icon name={state === 'correct' ? 'check' : 'close'} className={styles.answerIcon} width="18" height="18"/>}
        </label>
      })}
  </fieldset>
}
