import type { Answer, Question } from '../model/types.ts'

export type AnswerInputProps<Q extends Question = Question> = {
  question: Q
  answer: Answer
  setAnswer: (answer: Answer) => void
  locked: boolean
}

export function selectedIds(answer: Answer) {
  return Array.isArray(answer) ? answer : [answer]
}

export function reviewState(locked: boolean, correct: boolean, selected: boolean) {
  if (!locked) {
    return undefined
  }
  if (correct) {
    return 'correct'
  }
  return selected ? 'incorrect' : undefined
}

export function updateMatchingAnswer(
  answer: Answer,
  pairCount: number,
  index: number,
  value: string,
) {
  const next = Array.from({ length: pairCount }, (_, position) =>
    Array.isArray(answer) ? (answer[position] ?? '') : '',
  )
  next[index] = value
  return next
}
