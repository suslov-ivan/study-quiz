import type { Attempt, Mode } from '#entities/attempt'
import { isCorrect } from '#entities/lecture'
import type { Answer, Question } from '#entities/lecture'
import { shuffle } from '#shared/lib/shuffle'

export type Run = {
  questions: Question[]
  mode: Mode
  index: number
  answers: (Answer | null)[]
  review?: Answer | null
}
export type Result = { run: Run; attempt: Attempt; saved: boolean }

export type AdvanceResult =
  { type: 'next'; run: Run; answer: Answer } | { type: 'finished'; run: Run; attempt: Attempt }

export function advanceRun(run: Run, response: Answer | null): AdvanceResult {
  const answers = [...run.answers, response]
  const nextIndex = run.index + 1

  if (nextIndex === run.questions.length) {
    return {
      type: 'finished',
      run: { ...run, answers },
      attempt: summarize(run.questions, answers, run.mode),
    }
  }

  return {
    type: 'next',
    run: { ...run, index: nextIndex, answers, review: undefined },
    answer: emptyAnswer(run.questions[nextIndex]),
  }
}

export function prepare(
  questions: Question[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean,
  limit = questions.length,
): Question[] {
  const selected = (shuffleQuestions ? shuffle(questions) : questions).slice(0, limit)
  if (!shuffleOptions) {
    return selected
  }

  return selected.map((question) => {
    if (question.type === 'strike') {
      return question
    } // fragment positions are part of the sentence
    if (question.type === 'placement') {
      return { ...question, items: shuffle(question.items) }
    }
    if ('options' in question) {
      return { ...question, options: shuffle(question.options) }
    }
    if (question.type === 'matching' && question.choices) {
      return { ...question, choices: shuffle(question.choices) }
    }
    return question
  })
}

export function summarize(questions: Question[], answers: (Answer | null)[], mode: Mode): Attempt {
  const missed = questions
    .filter((question, index) => !isCorrect(question, answers[index]))
    .map((q) => q.id)
  return { score: questions.length - missed.length, total: questions.length, missed, mode }
}

export function emptyAnswer(question: Question): Answer {
  if (question.type === 'matching') {
    return question.pairs.map(() => '')
  }
  if (question.type === 'placement') {
    return question.items.map((item) => item.initial ?? '')
  }
  return question.type === 'multiple' ? [] : ''
}

export function hasAnswer(answer: Answer) {
  return typeof answer === 'string'
    ? Boolean(answer.trim())
    : answer.length > 0 && answer.every(Boolean)
}
