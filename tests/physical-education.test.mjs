import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { correctAnswer, isCorrect } from '#entities/lecture'
import { readHistory, saveAttempt, summarizeAttempts } from '#entities/attempt'
import { shuffle } from '#shared/lib/shuffle'
import { buildExam, canBuildExam, examGrade } from '../src/features/take-quiz/model/exam.ts'
import { prepare, summarize } from '../src/features/take-quiz/model/session.ts'

const directory = new URL('../src/entities/subject/data/physical-education/', import.meta.url)
const examRules = JSON.parse(readFileSync(new URL('subject.json', directory), 'utf8')).exam
const lectures = readdirSync(directory)
  .filter((file) => file.endsWith('.json') && file !== 'subject.json')
  .map((file) => JSON.parse(readFileSync(new URL(file, directory), 'utf8')))
const lecture3 = lectures.find((lecture) => lecture.id === 'lecture-3')
const sampleQuestions = ['q-02', 'q-34', 'q-01'].map((id) =>
  lecture3.questions.find((question) => question.id === id),
)
const [single, text, ontogenesis] = sampleQuestions
const multiple = { ...single, type: 'multiple', correct: ['homeostasis', 'regulation'] }
const nonempty = (value) => typeof value === 'string' && Boolean(value.trim())

test('lecture JSON uses unique IDs and valid answer keys', () => {
  assert.ok(lectures.length)
  assert.equal(new Set(lectures.map((lecture) => lecture.id)).size, lectures.length)
  for (const lecture of lectures) {
    assert.match(lecture.id, /^[a-z0-9-]+$/)
    assert.ok(nonempty(lecture.title) && lecture.questions.length)
    const questionIds = new Set()
    for (const question of lecture.questions) {
      assert.ok(nonempty(question.id) && !questionIds.has(question.id))
      questionIds.add(question.id)
      assert.ok(nonempty(question.prompt))
      assert.ok(
        nonempty(question.explanation),
        lecture.id + '/' + question.id + ' needs an explanation',
      )
      if (question.type === 'matching') {
        assert.ok(question.pairs.length > 1)
        assert.equal(new Set(question.pairs.map((pair) => pair.label)).size, question.pairs.length)
        const keys = question.pairs.map((pair) => pair.correct).sort()
        assert.equal(new Set(keys).size, keys.length)
        if (question.choices) {
          assert.ok(
            question.choices.every((option) => nonempty(option.id) && nonempty(option.label)),
          )
          assert.deepEqual(keys, question.choices.map((option) => option.id).sort())
        } else {
          assert.deepEqual(keys, question.pairs.map((_, index) => String(index + 1)).sort())
          assert.ok(nonempty(question.figureAlt))
          assert.ok(readFileSync(new URL('../public/' + question.figure, import.meta.url)).length)
        }
        continue
      }
      if (question.type === 'text') {
        assert.ok(question.accepted.length && question.accepted.every(nonempty))
        continue
      }
      assert.ok(['single', 'multiple'].includes(question.type))
      assert.ok(question.options.length >= 2)
      assert.ok(question.options.every((option) => nonempty(option.id) && nonempty(option.label)))
      const ids = new Set(question.options.map((option) => option.id))
      assert.equal(ids.size, question.options.length)
      const keys = question.type === 'single' ? [question.correct] : question.correct
      assert.ok(Array.isArray(keys) && keys.length && keys.every((id) => ids.has(id)))
      assert.equal(new Set(keys).size, keys.length)
    }
  }
})

test('single and text answers match the demo keys', () => {
  assert.equal(isCorrect(single, 'homeostasis'), true)
  assert.equal(isCorrect(single, 'regulation'), false)
  assert.equal(isCorrect(text, '  ЭПИТЕЛИАЛЬНАЯ   ТКАНЬ.  '), true)
  assert.equal(isCorrect(text, 'эпителий'), true)
  assert.equal(isCorrect(text, 'мышечная'), false)
  assert.equal(correctAnswer(ontogenesis), 'Развитием в онтогенезе')
})

test('multiple answers require the full set in any order', () => {
  assert.equal(isCorrect(multiple, ['regulation', 'homeostasis']), true)
  assert.equal(isCorrect(multiple, ['homeostasis']), false)
  assert.equal(isCorrect(multiple, ['homeostasis', 'regulation', 'ontogenesis']), false)
  assert.equal(isCorrect(multiple, ['homeostasis', 'homeostasis']), false)
})

test('shuffling keeps answer IDs and leaves original data intact', () => {
  const original = structuredClone(sampleQuestions)
  assert.deepEqual(
    shuffle([1, 2, 3], () => 0),
    [2, 3, 1],
  )
  assert.deepEqual(prepare(sampleQuestions, false, false), original)
  const shuffled = prepare(sampleQuestions, true, true)
  assert.deepEqual(shuffled.map((q) => q.id).sort(), original.map((q) => q.id).sort())
  assert.equal(correctAnswer(shuffled.find((q) => q.id === single.id)), correctAnswer(single))
  assert.deepEqual(sampleQuestions, original)
})

test('matching uses the number selected for each label', () => {
  const matching = lectures
    .flatMap((lecture) => lecture.questions)
    .find((question) => question.type === 'matching' && question.figure)
  const answer = matching.pairs.map((pair) => pair.correct)
  assert.equal(isCorrect(matching, answer), true)
  assert.equal(isCorrect(matching, [...answer].reverse()), false)
  assert.equal(isCorrect(matching, answer.slice(1)), false)
  assert.match(correctAnswer(matching), /Ротовая полость — 2/)
})

test('duration matching grades IDs and displays interval labels', () => {
  const question = lectures
    .flatMap((lecture) => lecture.questions)
    .find((item) => item.id === 'pdf-068')
  const [mixed] = prepare([question], true, true)
  assert.equal(isCorrect(mixed, ['1', '2', '3', '4']), true)
  assert.equal(isCorrect(mixed, ['2', '1', '3', '4']), false)
  assert.equal(isCorrect(mixed, ['1', '', '3', '4']), false)
  assert.match(correctAnswer(mixed), /Большая — от 3–5 до 30 мин/)
})

test('training limits questions and can shuffle options independently', () => {
  const [question] = prepare(sampleQuestions, false, true, 1)
  assert.equal(question.id, single.id)
  assert.equal(correctAnswer(question), correctAnswer(single))
  assert.equal(prepare(sampleQuestions, false, false, 1).length, 1)
})

test('common exam draws 60 unique questions across all seven lectures', () => {
  const questions = buildExam(lectures, examRules)
  assert.equal(questions.length, examRules.questions)
  assert.equal(new Set(questions.map((question) => question.id)).size, examRules.questions)
  const counts = new Map()
  for (const question of questions) {
    const [lectureId] = question.id.split('/')
    counts.set(lectureId, (counts.get(lectureId) ?? 0) + 1)
  }
  assert.deepEqual(
    [...counts.keys()].sort(),
    lectures
      .filter((lecture) => !lecture.demo)
      .map((lecture) => lecture.id)
      .sort(),
  )
  assert.ok([...counts.values()].every((count) => count === 8 || count === 9))
  const demo = { ...lecture3, id: 'demo', demo: true }
  assert.equal(canBuildExam([demo], examRules), false)
  assert.deepEqual(buildExam([demo], examRules), [])
  assert.ok(
    buildExam([...lectures, demo], examRules).every((question) => !question.id.startsWith('demo/')),
  )
  assert.equal(canBuildExam([...lectures, { id: 'empty', questions: [] }], examRules), false)
})

test('exam grade uses the exact 40-point boundary and a 100-point scale', () => {
  assert.equal(examGrade(23, examRules).passed, false)
  assert.deepEqual(examGrade(24, examRules), { points: 40, passed: true })
  assert.deepEqual(examGrade(60, examRules), { points: 100, passed: true })
})

test('result stores missed question IDs for retry', () => {
  assert.deepEqual(summarize(sampleQuestions, ['homeostasis', 'другая', 'ontogenesis'], 'exam'), {
    score: 2,
    total: 3,
    mode: 'exam',
    missed: [text.id],
  })
})

test('history isolates lectures, retains 20 attempts and tolerates storage errors', (t) => {
  const items = new Map()
  const storage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  t.after(() => {
    if (old) {
      Object.defineProperty(globalThis, 'localStorage', old)
    } else {
      delete globalThis.localStorage
    }
  })
  const attempt = summarize([single], ['regulation'], 'study')
  for (let index = 0; index < 21; index++) {
    assert.equal(saveAttempt('one', attempt), true)
  }
  assert.deepEqual(readHistory('one'), Array(20).fill(attempt))
  assert.deepEqual(readHistory('two'), [])
  storage.setItem('study-quiz:v1:two', '{invalid-json')
  assert.deepEqual(readHistory('two'), [])
  storage.setItem = () => {
    throw new Error('Quota exceeded')
  }
  assert.equal(saveAttempt('one', attempt), false)
})

test('statistics weights accuracy by answered questions and compares best attempts by ratio', () => {
  const latest = { score: 3, total: 5, missed: ['a', 'b'], mode: 'study' }
  const previous = { score: 2, total: 2, missed: [], mode: 'study' }
  assert.deepEqual(summarizeAttempts([latest, previous]), {
    count: 2,
    answered: 7,
    matched: 5,
    accuracy: 5 / 7,
    latest,
    best: previous,
  })
  assert.equal(summarizeAttempts([]).accuracy, undefined)
  assert.equal(summarizeAttempts([]).best, undefined)
  assert.equal(
    summarizeAttempts([{ score: 0, total: 1, missed: ['a'], mode: 'study' }]).accuracy,
    0,
  )
})

test('skipped questions count as mistakes in both modes', () => {
  for (const mode of ['study', 'exam']) {
    const attempt = summarize(sampleQuestions, [null, 'Эпителий', null], mode)
    assert.equal(attempt.total, 3)
    assert.equal(attempt.score, 1)
    assert.deepEqual(attempt.missed, [single.id, ontogenesis.id])
  }
})
