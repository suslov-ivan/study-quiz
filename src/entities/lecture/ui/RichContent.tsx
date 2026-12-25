import type { Answer, Question, RichPart } from '../model/types.ts'
import { correctAnswer, describeAnswer } from '../model/answer.ts'
import { keyedItems } from '#shared/lib/keyedItems'
import styles from './RichContent.module.scss'

// Apply the bundled font only where mathematical glyphs need it.
const mathGlyphs =
  /[\u00b0-\u00b3\u00b5\u00b7\u00b9\u00d7\u0370-\u03ff\u1d00-\u1dbf\u2032\u2070-\u209f\u2190-\u22ff\u27e8-\u27e9]|[\u20d0-\u20ff]/u

function MathText({ text }: { text: string }) {
  return mathGlyphs.test(text) ? <span className={styles.mathText}>{text}</span> : <>{text}</>
}

export function RichContent({
  parts,
  fallback,
}: Readonly<{ parts?: RichPart[]; fallback: string }>) {
  if (!parts?.length) {
    return <MathText text={fallback} />
  }
  return (
    <span className={styles.content}>
      {keyedItems(parts, (part) => JSON.stringify(part)).map(({ item: part, key }) =>
        'text' in part ? (
          <MathText key={key} text={part.text} />
        ) : (
          <img
            key={key}
            className={styles.image}
            src={import.meta.env.BASE_URL + part.image}
            alt={part.alt}
            width={part.width}
            height={part.height}
          />
        ),
      )}
    </span>
  )
}

// An omitted answer means the key; a null answer means the learner skipped the question.
export function RichAnswer({
  question,
  answer,
}: Readonly<{ question: Question; answer?: Answer | null }>) {
  if ('options' in question && question.options.some((option) => option.parts?.length)) {
    const value = answer === undefined ? question.correct : answer
    const ids = Array.isArray(value) ? value : [value]
    const options = question.options.filter(
      (option) =>
        ids.includes(option.id) ||
        (answer === undefined &&
          question.type === 'single' &&
          question.alternatives?.includes(option.id)),
    )
    return (
      <span className={styles.list}>
        {options.map((option) => (
          <span key={option.id}>
            <RichContent parts={option.parts} fallback={option.label} />
          </span>
        ))}
      </span>
    )
  }
  return (
    <MathText
      text={answer === undefined ? correctAnswer(question) : describeAnswer(question, answer)}
    />
  )
}
