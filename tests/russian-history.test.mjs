import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { correctAnswer, isCorrect, questionExplanation, sectionQuestions } from '#entities/lecture'
import { createSubject } from '#entities/subject'
import { prepare, summarize } from '../src/features/take-quiz/model/session.ts'

const directory = new URL('../src/entities/subject/data/russian-history/', import.meta.url)
const load = (name) => JSON.parse(readFileSync(new URL(name, directory), 'utf8'))
const subject = createSubject(
  load('subject.json'),
  readdirSync(directory)
    .filter((name) => /^topic-\d+\.json$/.test(name))
    .map(load),
)
const questions = subject.lectures.flatMap((topic) => topic.questions)
const nonempty = (value) => typeof value === 'string' && Boolean(value.trim())
const normalized = (value) =>
  value
    .toLocaleLowerCase('ru')
    .replaceAll('ё', 'е')
    .replace(/[^\p{L}\p{N}]/gu, '')

function keyAnswer(question) {
  if (question.type === 'text') {
    return question.accepted[0]
  }
  if (question.type === 'placement') {
    return question.items.map((item) => item.correct)
  }
  if (question.type === 'matching') {
    return question.pairs.map((pair) => pair.correct)
  }
  return question.correct
}

test('Russian history questions cover each topic and have unique source IDs and explanations', () => {
  assert.equal(subject.lectures.length, 26)
  assert.ok(questions.length >= 348)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  const fingerprints = new Set()
  for (const topic of subject.lectures) {
    assert.ok(topic.questions.length, topic.title)
    assert.ok(topic.questions.filter((q) => q.source === 'practice').length >= 3, topic.title)
    for (const q of topic.questions) {
      assert.ok(nonempty(q.prompt) && nonempty(questionExplanation(q)), q.id)
      // Generic matching/order prompts may legitimately repeat with different rows.
      const variants =
        q.type === 'matching'
          ? q.pairs.map(
              (pair) =>
                pair.label + ' ' + q.choices.find((choice) => choice.id === pair.correct)?.label,
            )
          : q.type === 'placement'
            ? q.items.map(
                (item) =>
                  item.label + ' ' + q.zones.find((zone) => zone.id === item.correct)?.label,
              )
            : q.type === 'text'
              ? q.accepted
              : q.options.map((option) => option.label)
      const fingerprint = JSON.stringify([normalized(q.prompt), variants.map(normalized).sort()])
      assert.ok(!fingerprints.has(fingerprint), q.id + ' is a duplicate question')
      fingerprints.add(fingerprint)
    }
  }
})

test('Russian history answer keys and all five question types work with shuffled quizzes', () => {
  assert.deepEqual([...new Set(questions.map((q) => q.type))].sort(), [
    'matching',
    'multiple',
    'placement',
    'single',
    'text',
  ])
  for (const q of questions) {
    if (q.type === 'matching') {
      assert.ok(q.pairs.length > 1)
      assert.equal(new Set(q.pairs.map((pair) => pair.label)).size, q.pairs.length)
      assert.ok(
        q.pairs.every(
          (pair) => nonempty(pair.label) && q.choices.some((choice) => choice.id === pair.correct),
        ),
      )
    } else if (q.type === 'placement') {
      assert.equal(q.items.length, q.zones.length)
      assert.equal(new Set(q.zones.map((zone) => zone.id)).size, q.zones.length)
      assert.ok(q.zones.every((zone) => nonempty(zone.label) && zone.capacity === 1))
      assert.ok(q.items.every((item) => q.zones.some((zone) => zone.id === item.correct)))
      assert.equal(new Set(q.items.map((item) => item.correct)).size, q.zones.length)
      assert.equal(q.rows.length, q.zones.length + 1)
    } else if (q.type === 'text') {
      assert.ok(q.accepted.length && q.accepted.every(nonempty))
    } else {
      assert.ok(q.options.length >= 2)
      const keys = q.type === 'single' ? [q.correct] : q.correct
      assert.ok(keys.length && keys.every((id) => q.options.some((option) => option.id === id)))
      assert.equal(new Set(keys).size, keys.length)
    }
    const choices = q.choices ?? q.options ?? q.items ?? []
    assert.equal(new Set(choices.map((choice) => choice.id)).size, choices.length)
    assert.ok(choices.every((choice) => nonempty(choice.id) && nonempty(choice.label)))
    const [shuffled] = prepare([q], true, true)
    assert.ok(isCorrect(shuffled, keyAnswer(shuffled)), q.id)
    assert.ok(nonempty(correctAnswer(shuffled)), q.id)
    assert.equal(isCorrect(shuffled, null), false)
  }
})

test('Russian history sections and all-topic practice include each question exactly once', () => {
  const all = sectionQuestions(subject.lectures)
  const bySection = subject.groups.flatMap((group) => sectionQuestions(group.lectures))
  assert.equal(all.length, questions.length)
  assert.deepEqual(bySection.map((q) => q.id).sort(), all.map((q) => q.id).sort())
  assert.equal(new Set(bySection.map((q) => q.id)).size, all.length)
  const result = summarize(all, all.map(keyAnswer), 'study')
  assert.equal(result.score, all.length)
  assert.deepEqual(result.missed, [])
})
