import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { readHistory, saveAttempt } from '#entities/attempt'
import { isCorrect, questionExplanation } from '#entities/lecture'
import {
  createSubject,
  createTrainingBank,
  examVariantHistoryKey,
  filterPracticeQuestions,
  subjectHistoryKey,
  trainingQuestions,
} from '#entities/subject'
import {
  buildExam,
  examAttemptGrade,
  examWeightTotal,
} from '../src/features/take-quiz/model/exam.ts'
import { prepare, summarize } from '../src/features/take-quiz/model/session.ts'

const directory = new URL('../src/entities/subject/data/russian-history/', import.meta.url)
const load = (file) => JSON.parse(readFileSync(new URL(file, directory), 'utf8'))
const demoConfig = load('exams/demo.json')
const config = load('subject.json')
const lectures = readdirSync(directory)
  .filter((file) => /^topic-\d+\.json$/.test(file))
  .map(load)
const subject = createSubject(config, lectures, [demoConfig])
const [demo] = subject.fixedExams
const questions = demo.questions

function keyAnswer(question) {
  return question.type === 'placement'
    ? question.items.map((item) => item.correct)
    : question.correct
}

test('history demo preserves the 40-question source order and all three task formats', () => {
  assert.equal(subject.fixedExams.length, 1)
  assert.equal(demo.id, demoConfig.id)
  assert.equal(demo.rules.questions, 40)
  assert.deepEqual(
    questions.map((q) => q.id),
    Array.from({ length: 40 }, (_, index) => 'demo-' + (index + 1)),
  )
  assert.equal(questions.filter((q) => q.type === 'single').length, 20)
  assert.equal(questions.filter((q) => q.type === 'multiple').length, 12)
  assert.equal(questions.filter((q) => q.type === 'placement').length, 8)
  assert.deepEqual(prepare(questions, false, false), questions)
  assert.equal(demo.weights['demo-3'], 0)
  assert.equal(examWeightTotal(demo.weights), 67)
  for (const q of questions) {
    if (q.id !== 'demo-3') {
      assert.equal(demo.weights[q.id], { single: 1, multiple: 2, placement: 3 }[q.type])
    }
    const labels = (q.options ?? q.items).map((item) => item.label)
    assert.ok(q.prompt.trim() && questionExplanation(q).trim())
    for (const label of labels) {
      assert.ok(questionExplanation(q).includes(label), q.id + ': ' + label)
    }
    assert.ok(isCorrect(q, keyAnswer(q)), q.id)
    assert.equal(isCorrect(q, null), false)
    if (q.type === 'placement') {
      assert.equal(q.items.length, 4)
      assert.equal(q.zones.length, 4)
      assert.equal(q.rows.length, 5)
      assert.deepEqual(
        q.items.map((item) => item.correct).sort(),
        q.zones.map((zone) => zone.id).sort(),
      )
      assert.ok(q.zones.every((zone) => zone.capacity === 1))
      assert.equal(isCorrect(q, [...keyAnswer(q)].reverse()), false)
    } else if (q.type === 'multiple') {
      assert.equal(q.correct.length, 3)
      assert.equal(isCorrect(q, q.correct.slice(1)), false)
      assert.equal(
        isCorrect(
          q,
          q.options.map((option) => option.id),
        ),
        false,
      )
    } else {
      assert.equal(isCorrect(q, q.options.find((option) => option.id !== q.correct).id), false)
    }
  }
})

test('weighted grades use source task weights rather than the number of correct answers', () => {
  function grade(missed) {
    const attempt = summarize(
      questions,
      questions.map((q) => (missed.includes(q.id) ? null : keyAnswer(q))),
      'exam',
    )
    return examAttemptGrade(attempt, demo.rules, demo.weights)
  }
  assert.deepEqual(grade([]), { points: 100, passed: true, rawPoints: 67, rawMax: 67 })
  assert.deepEqual(grade(['demo-3']), grade([]))
  assert.equal(grade(['demo-1']).rawPoints, 66)
  assert.equal(grade(['demo-6']).rawPoints, 65)
  assert.equal(grade(['demo-9']).rawPoints, 64)
  assert.deepEqual(grade(questions.map((q) => q.id)), {
    points: 0,
    passed: false,
    rawPoints: 0,
    rawMax: 67,
  })
  assert.equal(
    examAttemptGrade({ score: 24, total: 60, mode: 'exam', missed: [] }, config.exam).passed,
    true,
  )
})

test('the fixed variant and classic exam retain separate attempt histories', () => {
  const classic = buildExam(subject.lectures, subject.exam)
  assert.equal(classic.length, 60)
  assert.ok(classic.every((q) => q.id.startsWith('topic-')))
  const base = subjectHistoryKey(subject.id, 'exam')
  const demoKey = examVariantHistoryKey(base, demo.id)
  const data = new Map()
  // Provide storage via the existing global property descriptor for the duration of this test.
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value),
    },
  })
  try {
    const classicAttempt = summarize(
      classic,
      classic.map(() => null),
      'exam',
    )
    const demoAttempt = summarize(questions, questions.map(keyAnswer), 'exam')
    assert.ok(saveAttempt(base, classicAttempt))
    assert.ok(saveAttempt(demoKey, demoAttempt))
    assert.deepEqual(readHistory(base), [classicAttempt])
    assert.deepEqual(readHistory(demoKey), [demoAttempt])
  } finally {
    if (descriptor) {
      Object.defineProperty(globalThis, 'localStorage', descriptor)
    } else {
      delete globalThis.localStorage
    }
  }
})

function changeReference(index, changes) {
  return {
    ...demoConfig,
    questions: demoConfig.questions.map((ref, i) => (i === index ? { ...ref, ...changes } : ref)),
  }
}

test('fixed exam configurations reject invalid rules, weights and duplicate variants', () => {
  assert.throws(() => createSubject(config, lectures, [demoConfig, demoConfig]))
  assert.throws(() => createSubject(config, lectures, [{ ...demoConfig, id: 'classic' }]))
  assert.throws(() =>
    createSubject(config, lectures, [
      { ...demoConfig, rules: { ...demoConfig.rules, passScore: 101 } },
    ]),
  )
  assert.throws(() => createSubject(config, lectures, [changeReference(0, { weight: -1 })]))
  assert.throws(() => createSubject(config, lectures, [changeReference(0, { weight: Infinity })]))
  assert.throws(() =>
    createSubject(config, lectures, [
      { ...demoConfig, questions: demoConfig.questions.map((ref) => ({ ...ref, weight: 0 })) },
    ]),
  )
  assert.throws(() => createSubject(config, lectures, [{ ...demoConfig, questions: [] }]))
})

test('missing or duplicate question references and invalid selections fail at catalog load', () => {
  assert.throws(() => createSubject(config, lectures, [changeReference(0, { topicId: 'missing' })]))
  assert.throws(() =>
    createSubject(config, lectures, [changeReference(0, { questionId: 'missing' })]),
  )
  assert.throws(() => createSubject(config, lectures, [changeReference(0, { id: 'demo-2' })]))
  assert.throws(() =>
    createSubject(config, lectures, [
      changeReference(0, {
        topicId: demoConfig.questions[1].topicId,
        questionId: demoConfig.questions[1].questionId,
      }),
    ]),
  )
  assert.throws(() =>
    createSubject(config, lectures, [changeReference(2, { selection: ['2', '3'] })]),
  )
  assert.throws(() =>
    createSubject(config, lectures, [changeReference(2, { selection: ['1', '1'] })]),
  )
  assert.throws(() =>
    createSubject(config, lectures, [changeReference(8, { selection: ['1', 'unknown'] })]),
  )
})

test('fixed exam config holds only references, keeps stable IDs and obtains content from the bank', () => {
  assert.equal(demoConfig.questions.length, 40)
  assert.ok(!('questions' in demoConfig.rules))
  assert.ok(!('weights' in demoConfig))
  for (const ref of demoConfig.questions) {
    assert.ok(
      Object.keys(ref).every((key) =>
        ['id', 'topicId', 'questionId', 'weight', 'selection'].includes(key),
      ),
    )
  }
  const changed = structuredClone(lectures)
  const ref = demoConfig.questions[0]
  const bankQuestion = changed
    .find((lecture) => lecture.id === ref.topicId)
    .questions.find((q) => q.id === ref.questionId)
  bankQuestion.prompt = 'Updated prompt'
  bankQuestion.explanation = 'Updated explanation'
  const [exam] = createSubject(config, changed, [demoConfig]).fixedExams
  assert.equal(exam.questions[0].id, ref.id)
  assert.equal(exam.questions[0].prompt, 'Updated prompt')
  assert.equal(questionExplanation(exam.questions[0]), 'Updated explanation')
  assert.notEqual(questions[0].prompt, 'Updated prompt')
})

test('shortened exam tasks retain the full bank task and show only selected option explanations', () => {
  const refs = demoConfig.questions.filter((ref) => ref.selection)
  assert.deepEqual(
    refs.map((ref) => ref.id),
    ['demo-3', 'demo-9', 'demo-11', 'demo-32'],
  )
  for (const ref of refs) {
    const bankQuestion = lectures
      .find((lecture) => lecture.id === ref.topicId)
      .questions.find((q) => q.id === ref.questionId)
    const examQuestion = questions.find((q) => q.id === ref.id)
    const bankOptions = bankQuestion.options ?? bankQuestion.items
    const examOptions = examQuestion.options ?? examQuestion.items
    assert.equal(bankOptions.length, ref.selection.length + 1)
    assert.deepEqual(
      examOptions.map((option) => option.id),
      ref.selection,
    )
    const extra = bankOptions.find((option) => !ref.selection.includes(option.id))
    assert.ok(questionExplanation(bankQuestion).includes(extra.explanation))
    assert.ok(!questionExplanation(examQuestion).includes(extra.explanation))
    assert.ok(isCorrect(examQuestion, keyAnswer(examQuestion)))
    assert.ok(isCorrect(bankQuestion, keyAnswer(bankQuestion)))
  }
})

function normalizeLabel(label) {
  return label
    .toLocaleLowerCase('ru')
    .replaceAll('ё', 'е')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

function pairKey(first, second) {
  return [normalizeLabel(first), normalizeLabel(second)].sort().join(':')
}

function answerPairs(question) {
  if (question.type === 'placement') {
    return question.items.map((item) =>
      pairKey(item.label, question.zones.find((zone) => zone.id === item.correct).label),
    )
  }
  return question.pairs.map((pair) =>
    pairKey(pair.label, question.choices.find((choice) => choice.id === pair.correct).label),
  )
}

function correctLabels(question) {
  const ids = Array.isArray(question.correct) ? question.correct : [question.correct]
  return question.options
    .filter((option) => ids.includes(option.id))
    .map((option) => normalizeLabel(option.label))
    .sort()
}

test('all 40 demo tasks are available in their corresponding topics and the classic exam pool', () => {
  const bank = subject.lectures.flatMap((lecture) =>
    lecture.questions.map((question) => ({ lectureId: lecture.id, question })),
  )
  const pool = buildExam(subject.lectures, { ...subject.exam, questions: bank.length })
  assert.equal(pool.length, bank.length)
  const poolIds = new Set(pool.map((question) => question.id))
  const topics = [
    1, 1, 1, 1, 1, 5, 5, 5, 1, 1, 6, 6, 6, 6, 6, 6, 6, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 18,
    18, 18, 19, 19, 19, 19, 19, 19, 19, 23, 23, 23,
  ]
  for (const [index, demoQuestion] of questions.entries()) {
    const id = demoConfig.questions[index].questionId
    const matches = bank.filter(({ question }) => question.id === id)
    assert.equal(matches.length, 1, demoQuestion.id)
    const [{ lectureId, question }] = matches
    assert.equal(lectureId, 'topic-' + topics[index])
    assert.ok(poolIds.has(lectureId + '/' + id), demoQuestion.id)
    if (demoQuestion.type === 'placement') {
      const pairs = answerPairs(question)
      assert.ok(
        answerPairs(demoQuestion).every((pair) => pairs.includes(pair)),
        demoQuestion.id,
      )
    } else {
      assert.equal(question.type, demoQuestion.type)
      assert.deepEqual(correctLabels(question), correctLabels(demoQuestion))
      const labels = question.options.map((option) => normalizeLabel(option.label))
      assert.ok(
        demoQuestion.options.every((option) => labels.includes(normalizeLabel(option.label))),
        demoQuestion.id,
      )
    }
    assert.ok(
      (demoQuestion.items ?? demoQuestion.options).every((item) =>
        normalizeLabel(questionExplanation(question)).includes(normalizeLabel(item.label)),
      ),
      demoQuestion.id,
    )
    if (id !== demoQuestion.id) {
      assert.ok(!bank.some(({ question }) => question.id === demoQuestion.id))
    }
  }
})

test('practice can select the exact demo tasks without changing the full question bank', () => {
  const bank = createTrainingBank('history:all', subject.lectures, subject.fixedExams)
  assert.equal(
    bank.questions.length,
    subject.lectures.reduce((sum, topic) => sum + topic.questions.length, 0),
  )
  assert.deepEqual(
    bank.sources.map(({ id }) => id),
    ['exam:demo'],
  )
  const demoQuestions = trainingQuestions(bank, 'exam:demo')
  assert.equal(demoQuestions.length, 40)
  assert.equal(trainingQuestions(bank, 'all').length, bank.questions.length)
  assert.equal(trainingQuestions(bank, 'all', false).length, 255)
  assert.deepEqual(trainingQuestions(bank, 'exam:demo', false), demoQuestions)
  assert.equal(new Set(demoQuestions.map((question) => question.id)).size, 40)
  for (const [index, question] of demoQuestions.entries()) {
    const ref = demoConfig.questions[index]
    assert.deepEqual(question, { ...demo.questions[index], id: ref.topicId + '/' + ref.questionId })
    assert.ok(bank.questions.some((item) => item.id === question.id))
  }
  // Practice retains the normal workflow, including type/count selection and shuffling.
  const multiple = demoQuestions.filter((question) => question.type === 'multiple')
  assert.equal(multiple.length, 12)
  const selected = prepare(multiple, true, true, 5)
  assert.equal(selected.length, 5)
  assert.ok(selected.every((question) => multiple.some((item) => item.id === question.id)))
  const shuffled = prepare(demoQuestions, true, true)
  assert.equal(summarize(shuffled, shuffled.map(keyAnswer), 'study').score, 40)
  assert.equal(
    demoQuestions.find((question) => question.id.endsWith('/q-442611ca94136ff8fe6b-1')).options
      .length,
    3,
  )
})

test('additional lecture questions can be excluded at topic, section and subject level', () => {
  for (const scope of [
    ...subject.lectures.map((lecture) => ({ lectures: [lecture], kind: 'topic' })),
    ...subject.groups.map((group) => ({ lectures: group.lectures, kind: 'collection' })),
    { lectures: subject.lectures, kind: 'collection' },
  ]) {
    const bank = createTrainingBank(
      'history:filter',
      scope.lectures,
      subject.fixedExams,
      scope.kind,
    )
    const all = trainingQuestions(bank, 'all')
    const original = trainingQuestions(bank, 'all', false)
    assert.ok(all.some((q) => q.source === 'practice'))
    assert.ok(original.length > 0)
    assert.deepEqual(
      original,
      all.filter((q) => q.source !== 'practice'),
    )
    assert.deepEqual(trainingQuestions(bank, 'all', true), all)
    for (const source of bank.sources) {
      assert.deepEqual(trainingQuestions(bank, source.id, false), source.questions)
    }
  }
})

test('classic exam supports the original bank without additional practice questions', () => {
  const originalLectures = subject.lectures.map((lecture) => ({
    ...lecture,
    questions: filterPracticeQuestions(lecture.questions, false),
  }))
  const original = buildExam(originalLectures, subject.exam)
  assert.equal(original.length, subject.exam.questions)
  assert.ok(original.every((q) => q.source !== 'practice'))
  assert.equal(new Set(original.map((q) => q.id.split('/')[0])).size, 26)
  const all = subject.lectures.flatMap((lecture) => lecture.questions)
  const expanded = buildExam(subject.lectures, { ...subject.exam, questions: all.length })
  assert.equal(expanded.filter((q) => q.source === 'practice').length, 93)
})

test('demo practice sources are scoped to the current topic or section and use existing history IDs', () => {
  let topicCount = 0
  let sectionCount = 0
  for (const lecture of subject.lectures) {
    const bank = createTrainingBank(lecture.id, [lecture], subject.fixedExams, 'topic')
    const refs = demoConfig.questions.filter((ref) => ref.topicId === lecture.id)
    assert.equal(bank.questions.length, lecture.questions.length)
    if (!refs.length) {
      assert.deepEqual(bank.sources, [])
      continue
    }
    const selected = trainingQuestions(bank, 'exam:demo')
    assert.deepEqual(
      selected.map((question) => question.id),
      refs.map((ref) => ref.questionId),
    )
    assert.ok(selected.every((question) => bank.questions.some((item) => item.id === question.id)))
    topicCount += selected.length
  }
  for (const group of subject.groups) {
    const bank = createTrainingBank('section:' + group.id, group.lectures, subject.fixedExams)
    const ids = new Set(group.lectures.map((lecture) => lecture.id))
    const refs = demoConfig.questions.filter((ref) => ids.has(ref.topicId))
    if (!refs.length) {
      assert.deepEqual(bank.sources, [])
      continue
    }
    const selected = trainingQuestions(bank, 'exam:demo')
    assert.deepEqual(
      selected.map((question) => question.id),
      refs.map((ref) => ref.topicId + '/' + ref.questionId),
    )
    assert.ok(selected.every((question) => bank.questions.some((item) => item.id === question.id)))
    sectionCount += selected.length
  }
  assert.equal(topicCount, 40)
  assert.equal(sectionCount, 40)
  const normalBank = createTrainingBank('other', subject.lectures, [])
  assert.deepEqual(normalBank.sources, [])
  assert.deepEqual(trainingQuestions(normalBank, 'all'), normalBank.questions)
})
