import { useI18n } from '#shared/i18n'
import type { Answer, Question } from '../model/types.ts'
import { correctAnswer, describeAnswer, isCorrect } from '../model/answer.ts'
import styles from './AnswerFeedback.module.scss'

export function AnswerFeedback({ question, answer }: { question: Question; answer: Answer | null }) {
  const { t } = useI18n()
  const correct = isCorrect(question, answer)
  const answerText = describeAnswer(question, answer)
  return <div className={correct ? styles.correct : styles.incorrect}>
    <strong>{t(answer === null ? 'answerSkipped' : correct ? 'answerMatchesKey' : 'answerDiffersFromKey')}</strong>
    <p>{t('yourAnswer')} — {answerText ? <span lang="ru">{answerText}</span> : t('noAnswer')}</p>
    <p>{t('keyAnswer')} — <span lang="ru">{correctAnswer(question)}</span></p>
    {question.explanation && <p lang="ru">{question.explanation}</p>}
  </div>
}
