import { useI18n } from '#shared/i18n'
import type { Question } from '../model/types.ts'
import { RichContent } from './RichContent.tsx'
import { reviewState, selectedIds, updateMatchingAnswer } from './answerInput.ts'
import type { AnswerInputProps } from './answerInput.ts'
import styles from './AnswerField.module.scss'

type MatchingQuestion = Extract<Question, { type: 'matching' }>
type MatchingProps = AnswerInputProps<MatchingQuestion>

function MatchingMatrix({ question, answer, setAnswer, locked }: Readonly<MatchingProps>) {
  const choices = question.choices ?? []
  const selected = selectedIds(answer)

  return (
    <div className={styles.matrixScroll}>
      <table className={styles.matrix}>
        <thead>
          <tr>
            <th></th>
            {choices.map((choice) => (
              <th key={choice.id} scope="col">
                <RichContent parts={choice.parts} fallback={choice.label} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {question.pairs.map((pair, index) => (
            <tr key={pair.label}>
              <th scope="row" lang="ru">
                <RichContent fallback={pair.label} />
              </th>
              {choices.map((choice) => {
                const isSelected = selected[index] === choice.id
                const state = reviewState(locked, choice.id === pair.correct, isSelected)

                return (
                  <td key={choice.id} data-state={state}>
                    <input
                      type="radio"
                      name={'matrix-' + index}
                      aria-label={pair.label + ': ' + choice.label}
                      checked={isSelected}
                      onChange={() =>
                        setAnswer(
                          updateMatchingAnswer(answer, question.pairs.length, index, choice.id),
                        )
                      }
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function MatchingSelects({ question, answer, setAnswer }: MatchingProps) {
  const { t, locale, number } = useI18n()
  const choices =
    question.choices ??
    question.pairs.map((_, index) => ({
      id: String(index + 1),
      label: number(index + 1),
    }))

  return question.pairs.map((pair, index) => (
    <label key={pair.label} className={styles.matchingRow}>
      <span lang="ru">
        <RichContent fallback={pair.label} />
      </span>
      <select
        aria-label={pair.label}
        lang="ru"
        value={Array.isArray(answer) ? (answer[index] ?? '') : ''}
        onChange={(event) =>
          setAnswer(updateMatchingAnswer(answer, question.pairs.length, index, event.target.value))
        }
      >
        <option value="" lang={locale}>
          {question.choices ? t('selectOption') : t('numberOption')}
        </option>
        {choices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.label}
          </option>
        ))}
      </select>
    </label>
  ))
}

export function MatchingAnswerField(props: Readonly<MatchingProps>) {
  const { question } = props
  return (
    <>
      {question.figure && (
        <img
          className={styles.figure}
          src={import.meta.env.BASE_URL + question.figure}
          alt={question.figureAlt}
          lang="ru"
        />
      )}
      {question.presentation === 'radio' && question.choices ? (
        <MatchingMatrix {...props} />
      ) : (
        <MatchingSelects {...props} />
      )}
    </>
  )
}
