import { useI18n } from '#shared/i18n'
import type { Question } from '../model/types.ts'
import { RichContent } from './RichContent.tsx'
import { ChoiceAnswerField } from './ChoiceAnswerField.tsx'
import { MatchingAnswerField } from './MatchingAnswerField.tsx'
import { PlacementField } from './PlacementField.tsx'
import { reviewState, selectedIds } from './answerInput.ts'
import type { AnswerInputProps } from './answerInput.ts'
import styles from './AnswerField.module.scss'

const instructions = {
  single: 'singleInstruction',
  multiple: 'multipleInstruction',
  text: 'textInstruction',
  matching: 'matchingInstruction',
  placement: 'placementInstruction',
  strike: 'strikeInstruction',
  dropdown: 'dropdownInstruction',
} as const

type SelectionQuestion = Extract<Question, { type: 'strike' | 'dropdown' }>
type SelectionProps = AnswerInputProps<SelectionQuestion>

function StrikeAnswerField({ question, answer, setAnswer, locked }: Readonly<SelectionProps>) {
  const selected = selectedIds(answer)

  return (
    <div className={styles.fragments} lang="ru">
      {question.options.map((option) => {
        const isSelected = selected.includes(option.id)
        return (
          <button
            key={option.id}
            type="button"
            className={styles.fragment}
            aria-pressed={isSelected}
            data-state={reviewState(locked, option.id === question.correct, isSelected)}
            onClick={() => setAnswer(isSelected ? '' : option.id)}
          >
            <RichContent parts={option.parts} fallback={option.label} />
          </button>
        )
      })}
    </div>
  )
}

function DropdownAnswerField({ question, answer, setAnswer }: Readonly<SelectionProps>) {
  const { t, locale } = useI18n()

  return (
    <select
      className={styles.text}
      aria-label={t('yourAnswer')}
      lang="ru"
      value={typeof answer === 'string' ? answer : ''}
      onChange={(event) => setAnswer(event.target.value)}
    >
      <option value="" lang={locale}>
        {t('selectOption')}
      </option>
      {question.options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function TextAnswerField({ answer, setAnswer }: Readonly<AnswerInputProps>) {
  const { t } = useI18n()

  return (
    <input
      className={styles.text}
      aria-label={t('yourAnswer')}
      value={typeof answer === 'string' ? answer : ''}
      onChange={(event) => setAnswer(event.target.value)}
      autoComplete="off"
      placeholder={t('textInstruction')}
    />
  )
}

function AnswerInput({ question, ...props }: Readonly<AnswerInputProps>) {
  switch (question.type) {
    case 'placement':
      return <PlacementField key={question.id} question={question} {...props} />
    case 'strike':
      return <StrikeAnswerField question={question} {...props} />
    case 'dropdown':
      return <DropdownAnswerField question={question} {...props} />
    case 'matching':
      return <MatchingAnswerField question={question} {...props} />
    case 'text':
      return <TextAnswerField question={question} {...props} />
    case 'single':
    case 'multiple':
      return <ChoiceAnswerField question={question} {...props} />
  }
}

export function AnswerField(props: Readonly<AnswerInputProps>) {
  const { t } = useI18n()

  return (
    <fieldset disabled={props.locked} className={styles.answers}>
      <legend>{t(instructions[props.question.type])}</legend>
      <AnswerInput {...props} />
    </fieldset>
  )
}
