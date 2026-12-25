import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterCatalogGroups } from '../src/pages/catalog/model/catalog.ts'
import { reviewState, updateMatchingAnswer } from '../src/entities/lecture/ui/answerInput.ts'
import { advanceRun } from '../src/features/take-quiz/model/session.ts'

const single = {
  id: 'single',
  type: 'single',
  prompt: 'Question',
  options: [
    { id: 'yes', label: 'Yes' },
    { id: 'no', label: 'No' },
  ],
  correct: 'yes',
}
const matching = {
  id: 'matching',
  type: 'matching',
  prompt: 'Match',
  pairs: [
    { label: 'First', correct: 'a' },
    { label: 'Second', correct: 'b' },
  ],
  choices: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ],
}

test('review marking distinguishes correct, mistaken and unselected answers', () => {
  assert.equal(reviewState(false, true, true), undefined)
  assert.equal(reviewState(true, true, false), 'correct')
  assert.equal(reviewState(true, false, true), 'incorrect')
  assert.equal(reviewState(true, false, false), undefined)
})

test('changing one matching answer leaves the other selections and input untouched', () => {
  const answer = ['a', '', 'c']
  assert.deepEqual(updateMatchingAnswer(answer, 3, 1, 'b'), ['a', 'b', 'c'])
  assert.deepEqual(answer, ['a', '', 'c'])
  assert.deepEqual(updateMatchingAnswer('', 3, 1, 'b'), ['', 'b', ''])
})

test('catalog search uses both languages and keeps the full section question availability', () => {
  const lectures = [
    { id: 'a', title: 'Счёт', questions: [single], english: { title: 'Counting' } },
    { id: 'b', title: 'Лекция', questions: [], english: { title: 'Lecture' } },
  ]
  const groups = [{ id: 'group', title: 'Раздел', englishTitle: 'Section', lectures }]
  const histories = new Map([['a', [{ score: 1, total: 1, missed: [], mode: 'study' }]]])

  assert.deepEqual(
    filterCatalogGroups(groups, histories, 'счет', 'allTopics')[0].lectures.map((l) => l.id),
    ['a'],
  )
  assert.deepEqual(
    filterCatalogGroups(groups, histories, 'COUNTING', 'attempted')[0].lectures.map((l) => l.id),
    ['a'],
  )
  const result = filterCatalogGroups(groups, histories, 'section', 'notAttempted')
  assert.deepEqual(
    result[0].lectures.map((l) => l.id),
    ['b'],
  )
  assert.equal(result[0].hasQuestions, true)
  assert.equal(groups[0].lectures.length, 2)
  assert.deepEqual(filterCatalogGroups(groups, histories, 'unknown', 'allTopics'), [])
})

test('advancing a quiz resets the answer for the next question and finishes with the correct score', () => {
  const run = { questions: [single, matching], mode: 'study', index: 0, answers: [], review: 'yes' }
  const next = advanceRun(run, 'yes')
  assert.equal(next.type, 'next')
  assert.equal(next.run.index, 1)
  assert.deepEqual(next.run.answers, ['yes'])
  assert.equal(next.run.review, undefined)
  assert.deepEqual(next.answer, ['', ''])
  assert.deepEqual(run.answers, [])

  const finished = advanceRun(next.run, null)
  assert.equal(finished.type, 'finished')
  assert.deepEqual(finished.run.answers, ['yes', null])
  assert.deepEqual(finished.attempt, { score: 1, total: 2, missed: ['matching'], mode: 'study' })
  assert.equal(
    advanceRun({ ...run, mode: 'exam', questions: [single] }, 'yes').attempt.mode,
    'exam',
  )
})
