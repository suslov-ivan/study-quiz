import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  examAnswer,
  examAnswerStatus,
  examProgress,
  finishExam,
  navigateExam,
  nextExamQuestion,
  nextIncompleteQuestion,
  updateExamAnswer,
} from '../src/features/take-quiz/model/examSession.ts'
import { createRun } from '../src/features/take-quiz/model/session.ts'
import { examAttemptGrade } from '../src/features/take-quiz/model/exam.ts'

const single = {
  id: 'single',
  type: 'single',
  prompt: 'Single',
  options: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ],
  correct: 'a',
}
const multiple = {
  id: 'multiple',
  type: 'multiple',
  prompt: 'Multiple',
  options: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'c', label: 'C' },
  ],
  correct: ['a', 'c'],
}
const matching = {
  id: 'matching',
  type: 'matching',
  prompt: 'Matching',
  pairs: [
    { label: 'First', correct: 'x' },
    { label: 'Second', correct: 'y' },
  ],
  choices: [
    { id: 'x', label: 'X' },
    { id: 'y', label: 'Y' },
  ],
}
const placement = {
  id: 'placement',
  type: 'placement',
  prompt: 'Placement',
  zones: [
    { id: 'x', label: 'X' },
    { id: 'y', label: 'Y' },
  ],
  items: [
    { id: '1', label: 'One', correct: 'x' },
    { id: '2', label: 'Two', correct: 'y' },
  ],
}
const text = {
  id: 'text',
  type: 'text',
  prompt: 'Text',
  accepted: ['answer'],
}
const questions = [single, multiple, matching, placement, text]

test('next incomplete question wraps around, skips complete answers and excludes the current question', () => {
  const statuses = ['answered', 'unanswered', 'answered', 'partial', 'answered'].map(
    (status, index) => ({
      id: String(index),
      status,
    }),
  )
  assert.equal(nextIncompleteQuestion(statuses, 0), 1)
  assert.equal(nextIncompleteQuestion(statuses, 1), 3)
  assert.equal(nextIncompleteQuestion(statuses, 3), 1)
  assert.equal(nextIncompleteQuestion(statuses, 4), 1)
  statuses[1].status = 'answered'
  assert.equal(nextIncompleteQuestion(statuses, 3), undefined)
  statuses[3].status = 'answered'
  assert.equal(nextIncompleteQuestion(statuses, 0), undefined)
  assert.equal(nextIncompleteQuestion([], 0), undefined)
})

test('exam answers are indexed and survive jumps, backward navigation and replacement', () => {
  const initial = createRun(questions, 'exam')
  assert.deepEqual(initial.answers, [null, null, null, null, null])
  assert.equal(initial.index, 0)
  let run = updateExamAnswer(initial, 'b')
  run = navigateExam(run, 3)
  assert.deepEqual(examAnswer(run), ['', ''])
  run = updateExamAnswer(run, ['x', ''])
  run = navigateExam(run, 1)
  const draft = ['a', 'c']
  run = updateExamAnswer(run, draft)
  draft.pop()
  run = navigateExam(run, 0)
  assert.equal(examAnswer(run), 'b')
  run = updateExamAnswer(run, 'a')
  run = navigateExam(run, 3)
  assert.deepEqual(examAnswer(run), ['x', ''])
  run = navigateExam(run, 1)
  assert.deepEqual(examAnswer(run), ['a', 'c'])
  assert.deepEqual(run.answers, ['a', ['a', 'c'], null, ['x', ''], null])
  assert.deepEqual(initial.answers, [null, null, null, null, null])
  for (const index of [-1, questions.length, 1.5, NaN, run.index]) {
    assert.equal(navigateExam(run, index), run)
  }
})

test('exam progress distinguishes complete, partial and empty answers without scoring correctness', () => {
  let run = createRun(questions, 'exam')
  run = updateExamAnswer(run, 'b')
  run = navigateExam(run, 2)
  run = updateExamAnswer(run, ['x', ''])
  run = navigateExam(run, 3)
  run = updateExamAnswer(run, ['', ''])
  run = navigateExam(run, 4)
  run = updateExamAnswer(run, '  ')
  const progress = examProgress(run)
  assert.deepEqual(
    progress.statuses.map(({ status }) => status),
    ['answered', 'unanswered', 'partial', 'unanswered', 'unanswered'],
  )
  assert.equal(progress.answered, 1)
  assert.equal(progress.partial, 1)
  assert.equal(progress.unanswered, 3)
  assert.equal(examAnswerStatus([]), 'unanswered')
  assert.equal(examAnswerStatus(['b']), 'answered')
})

test('next permits skipped questions and reaching the last question does not finish the exam', () => {
  let run = createRun(questions, 'exam')
  for (let index = 1; index < questions.length; index++) {
    run = nextExamQuestion(run)
    assert.equal(run.index, index)
  }
  assert.equal(nextExamQuestion(run), run)
  run = navigateExam(run, 0)
  run = updateExamAnswer(run, 'a')
  assert.equal(run.index, 0)
  assert.deepEqual(run.answers, ['a', null, null, null, null])
})

test('finishing scores the latest answers and keeps partial drafts for review', () => {
  let run = createRun(questions, 'exam')
  run = updateExamAnswer(run, 'b')
  run = navigateExam(run, 1)
  run = updateExamAnswer(run, ['a', 'c'])
  run = navigateExam(run, 0)
  run = updateExamAnswer(run, 'a')
  run = navigateExam(run, 2)
  run = updateExamAnswer(run, ['x', ''])
  run = navigateExam(run, 4)
  run = updateExamAnswer(run, ' ')
  const completed = finishExam(run)
  assert.deepEqual(completed.run.answers, ['a', ['a', 'c'], ['x', ''], null, null])
  assert.deepEqual(completed.attempt, {
    mode: 'exam',
    score: 2,
    total: 5,
    missed: ['matching', 'placement', 'text'],
  })
  assert.equal(run.answers[4], ' ')
  const rules = { questions: 5, maxScore: 100, passScore: 40 }
  const weights = { single: 1, multiple: 2, matching: 3, placement: 3, text: 1 }
  assert.equal(examAttemptGrade(completed.attempt, rules, weights).rawPoints, 3)
  assert.equal(examAttemptGrade(completed.attempt, rules, weights).passed, false)
})

test('untouched initial placements do not score unless accepted, and clearing is reversible', () => {
  const initialPlacement = {
    ...placement,
    items: placement.items.map((item) => ({ ...item, initial: item.correct })),
  }
  let run = createRun([initialPlacement, single], 'exam')
  assert.deepEqual(examAnswer(run), ['x', 'y'])
  assert.equal(examProgress(run).answered, 0)
  assert.equal(finishExam(run).attempt.score, 0)
  run = navigateExam(run, 1)
  run = navigateExam(run, 0)
  assert.equal(run.answers[0], null)
  run = nextExamQuestion(run)
  assert.deepEqual(run.answers[0], ['x', 'y'])
  assert.equal(examProgress(run).answered, 1)
  run = navigateExam(run, 0)
  run = updateExamAnswer(run, ['', ''])
  run = navigateExam(run, 1)
  run = navigateExam(run, 0)
  assert.deepEqual(examAnswer(run), ['', ''])
  assert.equal(finishExam(run).run.answers[0], null)
  run = updateExamAnswer(run, null)
  assert.deepEqual(examAnswer(run), ['x', 'y'])
  assert.equal(examProgress(run).answered, 0)
})
