import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isCorrect } from '#entities/lecture'
import { keyedItems } from '#shared/lib/keyedItems'
import { buildExam } from '../src/features/take-quiz/model/exam.ts'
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

test('text normalization ignores terminal punctuation but not punctuation inside an answer', () => {
  const question = { id: 'text', type: 'text', prompt: 'Text', accepted: ['word pair'] }
  assert.equal(isCorrect(question, '  WORD   PAIR!?...  '), true)
  assert.equal(isCorrect(question, 'word. pair'), false)
  assert.equal(isCorrect(question, 'word pair' + '!'.repeat(100_000)), true)
  assert.equal(isCorrect(question, '!'.repeat(100_000) + 'x'), false)
})

test('placement checks exact card identities and preserves duplicate counts', () => {
  const question = {
    id: 'placement',
    type: 'placement',
    prompt: 'Place the cards',
    zones: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
    items: [
      { id: '1', label: 'Card', image: 'same.png', correct: 'a' },
      { id: '2', label: 'Card', image: 'same.png', correct: 'b' },
      { id: '3', label: 'Card', image: 'different.png', correct: 'a' },
    ],
  }
  assert.equal(isCorrect(question, ['a', 'b', 'a']), true)
  assert.equal(isCorrect(question, ['b', 'a', 'a']), true)
  assert.equal(isCorrect(question, ['a', 'a', 'b']), false)
  assert.equal(isCorrect(question, ['a', 'a', 'a']), false)
  assert.equal(isCorrect(question, ['a', 'b', 'unknown']), false)
})

test('content-based keys stay distinct for repeats and stable for reordered distinct entries', () => {
  const initial = keyedItems(['a', 'b', 'a'], (item) => item)
  assert.equal(new Set(initial.map(({ key }) => key)).size, 3)
  assert.deepEqual(
    keyedItems(['a', 'a', 'b'], (item) => item),
    [initial[0], initial[2], initial[1]],
  )
})

test('exam selection handles uneven banks without duplicates or demo questions', () => {
  const lectures = [
    { id: 'short', questions: [single] },
    { id: 'long', questions: [single, matching, { ...single, id: 'third' }] },
    { id: 'demo', demo: true, questions: [single] },
  ]
  const rules = { questions: 4, maxScore: 4, passScore: 3 }
  assert.deepEqual(
    buildExam(lectures, rules)
      .map(({ id }) => id)
      .sort((a, b) => a.localeCompare(b)),
    ['long/matching', 'long/single', 'long/third', 'short/single'],
  )
  assert.deepEqual(buildExam(lectures, { ...rules, questions: 5 }), [])
})
