import type { Answer } from '#entities/lecture'
import { emptyAnswer, hasAnswer, summarize } from './session.ts'
import type { ExamRun } from './session.ts'

export type ExamAnswerStatus = 'unanswered' | 'partial' | 'answered'
export type ExamQuestionStatus = { id: string; status: ExamAnswerStatus }

export function examAnswer(run: ExamRun): Answer {
  return run.answers[run.index] ?? emptyAnswer(run.questions[run.index])
}

export function examAnswerStatus(answer: Answer | null): ExamAnswerStatus {
  if (answer === null) {
    return 'unanswered'
  }
  if (hasAnswer(answer)) {
    return 'answered'
  }
  return Array.isArray(answer) && answer.some(Boolean) ? 'partial' : 'unanswered'
}

export function examProgress(run: ExamRun) {
  const statuses = run.questions.map((question, index) => ({
    id: question.id,
    status: examAnswerStatus(run.answers[index] ?? null),
  }))
  const answered = statuses.filter(({ status }) => status === 'answered').length
  const partial = statuses.filter(({ status }) => status === 'partial').length
  return { statuses, answered, partial, unanswered: run.questions.length - answered - partial }
}

export function nextIncompleteQuestion(statuses: ExamQuestionStatus[], current: number) {
  for (let offset = 1; offset < statuses.length; offset++) {
    const index = (current + offset) % statuses.length
    if (statuses[index].status !== 'answered') {
      return index
    }
  }
  return undefined
}

export function updateExamAnswer(run: ExamRun, answer: Answer | null): ExamRun {
  const answers = [...run.answers]
  answers[run.index] = Array.isArray(answer) ? [...answer] : answer
  return { ...run, answers }
}

export function navigateExam(run: ExamRun, index: number): ExamRun {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= run.questions.length ||
    index === run.index
  ) {
    return run
  }
  return { ...run, index }
}

export function nextExamQuestion(run: ExamRun): ExamRun {
  if (run.index === run.questions.length - 1) {
    return run
  }
  // Explicitly continuing accepts a complete initial ordering, if the learner did not edit it.
  const answer = examAnswer(run)
  const updated =
    run.answers[run.index] === null && hasAnswer(answer) ? updateExamAnswer(run, answer) : run
  return navigateExam(updated, run.index + 1)
}

export function finishExam(run: ExamRun) {
  // Empty drafts count as skipped; partially completed answers remain available in the review.
  const answers = run.answers.map((answer) =>
    examAnswerStatus(answer) === 'unanswered' ? null : answer,
  )
  const completed = { ...run, answers }
  return { run: completed, attempt: summarize(completed.questions, answers, 'exam') }
}
