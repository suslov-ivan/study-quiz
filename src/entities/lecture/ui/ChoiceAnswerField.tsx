import { Icon } from '#shared/ui/Icon.tsx'
import type { Question } from '../model/types.ts'
import { RichContent } from './RichContent.tsx'
import { reviewState, selectedIds } from './answerInput.ts'
import type { AnswerInputProps } from './answerInput.ts'
import styles from './AnswerField.module.scss'

type ChoiceQuestion = Extract<Question, { type: 'single' | 'multiple' }>

export function ChoiceAnswerField({
  question,
  answer,
  setAnswer,
  locked,
}: AnswerInputProps<ChoiceQuestion>) {
  const selected = selectedIds(answer)
  const singleChoice = question.type === 'single'

  function changeSelection(id: string, checked: boolean) {
    if (singleChoice) {
      setAnswer(id)
    } else {
      setAnswer(checked ? [...selected, id] : selected.filter((selectedId) => selectedId !== id))
    }
  }

  return question.options.map((option) => {
    const isSelected = selected.includes(option.id)
    const isCorrect =
      question.type === 'single'
        ? option.id === question.correct || question.alternatives?.includes(option.id) === true
        : question.correct.includes(option.id)
    const state = reviewState(locked, isCorrect, isSelected)

    return (
      <label key={option.id} className={styles.option} data-state={state}>
        <input
          type={singleChoice ? 'radio' : 'checkbox'}
          name="answer"
          checked={isSelected}
          onChange={(event) => changeSelection(option.id, event.target.checked)}
        />
        <span lang="ru">
          <RichContent parts={option.parts} fallback={option.label} />
        </span>
        {state && (
          <Icon
            name={state === 'correct' ? 'check' : 'close'}
            className={styles.answerIcon}
            width="18"
            height="18"
          />
        )}
      </label>
    )
  })
}
