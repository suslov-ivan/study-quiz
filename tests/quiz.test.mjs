import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { correctAnswer, isCorrect, sectionHistoryKey, sectionQuestions } from '#entities/lecture'
import { createSubject } from '#entities/subject'
import { readHistory, saveAttempt, summarizeAttempts } from '#entities/attempt'
import { shuffle } from '#shared/lib/shuffle'
import { buildExam, canBuildExam, examGrade } from '../src/features/take-quiz/model/exam.ts'
import {
  prepare,
  snapshotMissedAnswers,
  summarize,
} from '../src/features/take-quiz/model/session.ts'

const directory = new URL('../src/entities/subject/data/itis/', import.meta.url)
const config = JSON.parse(readFileSync(new URL('subject.json', directory), 'utf8'))
const examRules = config.exam
const lectures = readdirSync(directory)
  .filter((file) => file.endsWith('.json') && file !== 'subject.json')
  .map((file) => JSON.parse(readFileSync(new URL(file, directory), 'utf8')))
const firstTopic = lectures.find((lecture) => lecture.id === 'topic-1-1')
const single = firstTopic.questions[0]
const text = lectures
  .find((lecture) => lecture.id === 'topic-2-1')
  .questions.find((q) => q.type === 'text')
const anotherSingle = firstTopic.questions[1]
const multiple = firstTopic.questions.find((q) => q.type === 'multiple')
const sampleQuestions = [single, text, anotherSingle]
const nonempty = (value) => typeof value === 'string' && Boolean(value.trim())

test('lecture JSON uses unique IDs and prompts and valid answer keys', () => {
  assert.equal(lectures.length, 15)
  assert.equal(new Set(lectures.map((lecture) => lecture.id)).size, lectures.length)
  const prompts = new Map()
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
      const prompt = question.prompt
        .toLocaleLowerCase('ru')
        .replaceAll('ё', 'е')
        .replace(/[^\p{L}\p{N}]/gu, '')
      const location = lecture.id + '/' + question.id
      assert.ok(!prompts.has(prompt), location + ' repeats ' + prompts.get(prompt))
      prompts.set(prompt, location)
      if (question.type === 'matching') {
        assert.ok(question.pairs.length > 1)
        assert.equal(new Set(question.pairs.map((pair) => pair.label)).size, question.pairs.length)
        const keys = question.pairs.map((pair) => pair.correct).sort()
        if (question.choices) {
          assert.ok(
            question.choices.every((option) => nonempty(option.id) && nonempty(option.label)),
          )
          assert.deepEqual(
            [...new Set(keys)].sort(),
            question.choices.map((option) => option.id).sort(),
          )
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
      assert.ok((question.alternatives ?? []).every((id) => ids.has(id) && !keys.includes(id)))
    }
  }
})

test('single and text answers match the imported keys', () => {
  assert.equal(isCorrect(single, '2'), true)
  assert.equal(isCorrect(single, '1'), false)
  assert.equal(isCorrect(text, '  ПОЧТА.  '), true)
  assert.equal(isCorrect(text, 'служба'), false)
  assert.equal(correctAnswer(anotherSingle), 'сотрутся')
  const ambiguous = lectures
    .find((lecture) => lecture.id === 'topic-3-4')
    .questions.find((q) => q.id === 'q-1489')
  assert.equal(isCorrect(ambiguous, '2'), true)
  assert.equal(isCorrect(ambiguous, '4'), true)
  assert.equal(isCorrect(ambiguous, '1'), false)
})

test('PDF keys correct earlier answers and the catalog includes the additional topics', () => {
  const question = (topic, id) =>
    lectures
      .find((lecture) => lecture.id === 'topic-' + topic)
      .questions.find((item) => item.id === id)
  assert.equal(correctAnswer(question('2-1', 'q-642')), 'шлюз')
  assert.equal(correctAnswer(question('3-1', 'q-1212')), 'GIF')
  assert.equal(correctAnswer(question('3-2', 'q-1277')), 'встраиваемые микросхемы')
  assert.match(correctAnswer(question('2-5', 'q-1010')), /подтвержденная/)
  assert.equal(correctAnswer(question('5-2', 'pdf-04')), 'след')
})

test('multiple answers require the full set in any order', () => {
  assert.equal(isCorrect(multiple, [...multiple.correct].reverse()), true)
  assert.equal(isCorrect(multiple, multiple.correct.slice(1)), false)
  assert.equal(isCorrect(multiple, [...multiple.correct, multiple.correct[0]]), false)
  assert.equal(
    isCorrect(
      multiple,
      multiple.correct.map(() => multiple.correct[0]),
    ),
    false,
  )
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

test('numbered steps use the order from the Word table', () => {
  const question = lectures
    .find((lecture) => lecture.id === 'topic-2-4')
    .questions.find((q) => q.type === 'matching')
  const [mixed] = prepare([question], true, true)
  const answer = question.pairs.map((pair) => pair.correct)
  assert.equal(isCorrect(mixed, answer), true)
  assert.equal(isCorrect(mixed, [...answer].reverse()), false)
  assert.match(correctAnswer(mixed), /Формирование требований к системе — 1/)
})

test('categories can be used for more than one item', () => {
  const question = lectures
    .find((lecture) => lecture.id === 'topic-3-4')
    .questions.find((q) => q.id === 'q-1495')
  const answer = question.pairs.map((pair) => pair.correct)
  assert.equal(isCorrect(question, answer), true)
  assert.equal(isCorrect(question, answer.slice(1)), false)
  assert.match(correctAnswer(question), /Excel — Microsoft Office/)
  assert.match(correctAnswer(question), /Writer — LibreOffice/)
})

test('training limits questions and can shuffle options independently', () => {
  const [question] = prepare(sampleQuestions, false, true, 1)
  assert.equal(question.id, single.id)
  assert.equal(correctAnswer(question), correctAnswer(single))
  assert.equal(prepare(sampleQuestions, false, false, 1).length, 1)
})

test('section training includes only its topics and keeps repeated local question IDs distinct', () => {
  const groups = createSubject(config, lectures).groups
  assert.deepEqual(
    groups.map((group) => group.id),
    ['1', '2', '3', '4', '5'],
  )
  const section = groups[0]
  assert.deepEqual(
    section.lectures.map((topic) => topic.id),
    ['topic-1-1', 'topic-1-2'],
  )
  assert.equal(
    sectionQuestions(section.lectures).length,
    section.lectures[0].questions.length + section.lectures[1].questions.length,
  )

  const bank = sectionQuestions(
    section.lectures.map((topic) => ({ ...topic, questions: [single] })),
  )
  assert.deepEqual(
    bank.map((question) => question.id),
    ['topic-1-1/' + single.id, 'topic-1-2/' + single.id],
  )
  assert.deepEqual(summarize(bank, [single.correct, null], 'study').missed, [bank[1].id])
  assert.equal(sectionHistoryKey(section.id), 'section:1')
})

test('common exam draws 60 unique questions across every topic', () => {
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
  assert.ok([...counts.values()].every((count) => count === examRules.questions / lectures.length))
  const demo = { ...firstTopic, id: 'demo', demo: true }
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
  assert.deepEqual(summarize(sampleQuestions, ['2', 'другая', '2'], 'exam'), {
    score: 2,
    total: 3,
    mode: 'exam',
    missed: [text.id],
  })
})

test('mistake snapshots preserve submitted placement labels and distinguish skipped answers', () => {
  const placement = {
    id: 'placement',
    type: 'placement',
    zones: [
      { id: 'east', label: 'Восток' },
      { id: 'west', label: 'Запад' },
    ],
    items: [
      { id: 'second', label: 'Второй', correct: 'west' },
      { id: 'first', label: 'Первый', correct: 'east' },
    ],
  }
  const run = {
    mode: 'study',
    questions: [placement, text],
    answers: [['east', 'west'], null],
    index: 1,
  }
  const attempt = summarize(run.questions, run.answers, run.mode)
  assert.deepEqual(snapshotMissedAnswers(run, attempt.missed), [
    'Восток — Второй\nЗапад — Первый',
    null,
  ])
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
  const attempt = summarize([single], ['1'], 'study')
  for (let index = 0; index < 21; index++) {
    assert.equal(saveAttempt('one', attempt), true)
  }
  assert.deepEqual(readHistory('one'), Array(20).fill(attempt))
  const reviewed = { ...attempt, missedAnswers: ['submitted answer'] }
  assert.equal(saveAttempt('one', reviewed), true)
  assert.deepEqual(readHistory('one'), [reviewed, ...Array(19).fill(attempt)])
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
    const attempt = summarize(sampleQuestions, [null, 'почта', null], mode)
    assert.equal(attempt.total, 3)
    assert.equal(attempt.score, 1)
    assert.deepEqual(attempt.missed, [single.id, anotherSingle.id])
  }
})
