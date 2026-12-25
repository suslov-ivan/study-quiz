import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { correctAnswer, isCorrect, sectionQuestions } from '#entities/lecture'
import { createSubject } from '#entities/subject'
import { splitMathText } from '#shared/lib/mathText'
import { prepare, summarize } from '../src/features/take-quiz/model/session.ts'

const directory = new URL('../src/entities/subject/data/mathematics/', import.meta.url)
const load = (name) => JSON.parse(readFileSync(new URL(name, directory), 'utf8'))
const subject = createSubject(
  load('subject.json'),
  readdirSync(directory)
    .filter((name) => /^topic-\d+\.json$/.test(name))
    .map(load),
)
const questions = sectionQuestions(subject.lectures)

test('mathematics organizes all 24 topics into nine focused sections without assumed exam rules', () => {
  assert.deepEqual(
    subject.groups.map((group) => group.id),
    [
      'linear-algebra',
      'vector-algebra',
      'plane-geometry',
      'spatial-geometry',
      'limits-continuity',
      'derivatives-differentials',
      'analysis-applications',
      'multivariable-calculus',
      'multivariable-applications',
    ],
  )
  assert.deepEqual(
    subject.groups.flatMap((group) => group.lectures.map((lecture) => lecture.id)),
    Array.from({ length: 24 }, (_, index) => 'topic-' + (index + 1)),
  )
  for (const group of subject.groups) {
    assert.ok(
      group.lectures.every((lecture) => lecture.topic === group.title),
      group.id,
    )
  }
  assert.deepEqual(
    subject.groups.map((group) => group.lectures.length),
    [4, 2, 2, 3, 3, 2, 3, 3, 2],
  )
  assert.deepEqual(
    subject.groups.map((group) => sectionQuestions(group.lectures).length),
    [45, 24, 30, 36, 35, 29, 33, 30, 22],
  )
  assert.equal(subject.exam, undefined)
  assert.equal(questions.length, 284)
  assert.equal(new Set(questions.map((question) => question.id)).size, questions.length)
  assert.equal(new Set(questions.map((question) => question.prompt)).size, questions.length)
  assert.ok(subject.lectures.every((lecture) => lecture.questions.length >= 8))
})

test('every mathematics question has distinct options, a valid answer, and theory feedback', () => {
  for (const question of questions) {
    assert.ok(['single', 'multiple'].includes(question.type), question.id)
    assert.equal(question.source, 'practice', question.id)
    assert.equal(question.outsideControlTest, true, question.id)
    assert.ok(question.explanation.length >= 80, question.id)
    assert.equal(question.options.length, 4, question.id)
    assert.equal(new Set(question.options.map((option) => option.id)).size, 4, question.id)
    assert.equal(new Set(question.options.map((option) => option.label)).size, 4, question.id)
    const keys = question.type === 'multiple' ? question.correct : [question.correct]
    assert.ok(keys.length > 0 && keys.length < question.options.length, question.id)
    assert.ok(
      keys.every((id) => question.options.some((option) => option.id === id)),
      question.id,
    )
    assert.ok(isCorrect(question, question.correct), question.id)
    assert.equal(isCorrect(question, null), false, question.id)
    assert.ok(correctAnswer(question).trim(), question.id)
    assert.doesNotMatch(
      question.prompt,
      /округлите|введите числовой ответ|вычислите численно/iu,
      question.id,
    )
  }
  assert.ok(questions.some((question) => question.type === 'multiple'))
})

test('formulas are text-based LaTeX with paired delimiters in prompts, options and explanations', () => {
  let formulas = 0
  for (const question of questions) {
    assert.equal(question.promptParts, undefined, question.id)
    for (const option of question.options) {
      assert.equal(option.parts, undefined, question.id)
    }
    for (const value of [
      question.prompt,
      question.explanation,
      ...question.options.map((option) => option.label),
    ]) {
      const parts = splitMathText(value)
      for (const part of parts) {
        if (part.kind === 'math') {
          formulas++
          assert.ok(part.value.trim(), question.id)
        } else {
          assert.doesNotMatch(part.value, /\$/, question.id)
        }
      }
    }
  }
  assert.ok(formulas >= 600, 'Formula-rich bank expected')
})

test('topics, sections and whole-subject training retain all answer keys after shuffling', () => {
  const sectionBank = subject.groups.flatMap((group) => sectionQuestions(group.lectures))
  assert.deepEqual(
    sectionBank.map((question) => question.id).sort(),
    questions.map((question) => question.id).sort(),
  )
  const shuffled = prepare(questions, true, true)
  for (const question of shuffled) {
    assert.ok(isCorrect(question, question.correct), question.id)
  }
  assert.equal(
    summarize(
      shuffled,
      shuffled.map((question) => question.correct),
      'study',
    ).score,
    questions.length,
  )
  assert.equal(prepare(questions, true, true, 30).length, 30)
})
