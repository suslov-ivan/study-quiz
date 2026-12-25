import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { correctAnswer, isCorrect, sectionQuestions } from '#entities/lecture'
import { createSubject } from '#entities/subject'
import {
  emptyAnswer,
  hasAnswer,
  prepare,
  summarize,
} from '../src/features/take-quiz/model/session.ts'
import { movePlacementItem } from '../src/entities/lecture/model/placement.ts'

const directory = new URL('../src/entities/subject/data/project-activity/', import.meta.url)
const load = (name) => JSON.parse(readFileSync(new URL(name, directory), 'utf8'))
const subject = createSubject(
  load('subject.json'),
  readdirSync(directory)
    .filter((name) => /^topic-\d+-\d+\.json$/.test(name))
    .map(load),
)
const questions = subject.lectures.flatMap((lecture) => lecture.questions)
const key = (q) =>
  q.type === 'placement'
    ? q.items.map((item) => item.correct)
    : q.type === 'matching'
      ? q.pairs.map((pair) => pair.correct)
      : q.type === 'text'
        ? q.accepted[0]
        : q.correct
const placements = questions.filter((q) => q.type === 'placement')
const uniqueIds = (entries) => assert.equal(new Set(entries.map((e) => e.id)).size, entries.length)
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0

test('project activity has every course topic, all 157 graded exercises and detailed explanations', () => {
  assert.deepEqual(
    subject.groups.map((g) => g.lectures.length),
    [4, 2, 3, 3, 1],
  )
  assert.equal(subject.lectures.length, 13)
  assert.equal(questions.length, 157)
  uniqueIds(questions)
  const counts = {}
  for (const q of questions) {
    assert.ok(nonempty(q.prompt) && q.explanation.length >= 120, q.id)
    counts[q.type] = (counts[q.type] ?? 0) + 1
    if (q.type === 'text') {
      assert.ok(q.accepted.every(nonempty))
    } else if (q.type === 'matching') {
      assert.equal(q.presentation, 'radio')
      assert.equal(q.pairs.length, 12)
      assert.ok(
        q.pairs.every(
          (pair) => nonempty(pair.label) && q.choices.some((c) => c.id === pair.correct),
        ),
      )
    } else if (q.type !== 'placement') {
      uniqueIds(q.options)
      const keys = Array.isArray(q.correct) ? q.correct : [q.correct]
      assert.ok(
        q.options.every((o) => nonempty(o.label)) &&
          keys.every((id) => q.options.some((o) => o.id === id)),
        q.id,
      )
    }
  }
  assert.deepEqual(counts, {
    multiple: 53,
    single: 63,
    placement: 14,
    dropdown: 1,
    matching: 1,
    strike: 6,
    text: 19,
  })
})

test('correct keys remain valid with random order, all topic and subject tests', () => {
  const bank = sectionQuestions(subject.lectures)
  const bySection = subject.groups.flatMap((g) => sectionQuestions(g.lectures))
  assert.deepEqual(bank.map((q) => q.id).sort(), bySection.map((q) => q.id).sort())
  const shuffled = prepare(bank, true, true)
  for (const q of shuffled) {
    assert.ok(isCorrect(q, key(q)), q.id)
    assert.ok(nonempty(correctAnswer(q)), q.id)
    assert.equal(isCorrect(q, null), false)
    if (q.type === 'strike') {
      const original = bank.find((item) => item.id === q.id)
      assert.deepEqual(q.options, original.options)
    }
  }
  assert.equal(summarize(shuffled, shuffled.map(key), 'study').score, 157)
})

test('all placement cards, zones, trees, table cells and embedded images are valid', () => {
  assert.equal(placements.length, 14)
  for (const q of placements) {
    uniqueIds(q.items)
    uniqueIds(q.zones)
    const zones = new Map(q.zones.map((zone) => [zone.id, zone]))
    for (const item of q.items) {
      assert.ok(nonempty(item.label) && zones.has(item.correct), q.id)
      if (item.initial) {
        assert.ok(zones.has(item.initial))
      }
      if (item.image) {
        assert.ok(readFileSync(new URL('../public/' + item.image, import.meta.url)).length)
      }
    }
    for (const zone of q.zones) {
      if (zone.capacity) {
        assert.ok(q.items.filter((item) => item.correct === zone.id).length <= zone.capacity)
      }
      const seen = new Set([zone.id])
      let current = zone
      while (current.parent) {
        assert.ok(zones.has(current.parent) && !seen.has(current.parent), q.id)
        seen.add(current.parent)
        current = zones.get(current.parent)
      }
    }
    if (q.layout === 'table') {
      const cells = q.rows.flat()
      assert.deepEqual(
        cells
          .filter((c) => 'zone' in c)
          .map((c) => c.zone)
          .sort(),
        [...zones.keys()].sort(),
      )
      for (const c of cells) {
        if (c.image) {
          assert.ok(readFileSync(new URL('../public/' + c.image, import.meta.url)).length)
        }
      }
    }
    if (q.layout === 'tree') {
      assert.equal(q.zones.length, 20)
      assert.equal(q.zones.filter((zone) => !zone.parent).length, 1)
    }
  }
})

test('placement card moves, returning and replacing are valid; repeated equivalent cards are interchangeable', () => {
  const q = placements.find((q) => q.layout === 'table' && q.items.length === 16)
  let answer = emptyAnswer(q)
  assert.equal(hasAnswer(answer), false)
  const index = q.items.findIndex((item) => item.label === 'Национальный')
  const duplicate = q.items.findIndex((item, i) => item.label === 'Национальный' && i !== index)
  const target = q.items[index].correct
  answer = movePlacementItem(q, answer, index, target)
  assert.equal(answer[index], target)
  answer = movePlacementItem(q, answer, duplicate, target)
  assert.equal(answer[index], '')
  assert.equal(answer[duplicate], target)
  answer = movePlacementItem(q, answer, duplicate, '')
  assert.equal(answer[duplicate], '')
  assert.equal(isCorrect(q, answer), false)
  const swapped = key(q)
  ;[swapped[index], swapped[duplicate]] = [swapped[duplicate], swapped[index]]
  assert.equal(isCorrect(q, swapped), true)
  assert.equal(isCorrect(q, swapped.slice(1)), false)
})

test('corrective stakeholder task starts with exactly one misplaced card and can be reset', () => {
  const q = placements.find((q) => q.items.some((item) => item.initial))
  const starting = emptyAnswer(q)
  assert.equal(hasAnswer(starting), true)
  assert.equal(isCorrect(q, starting), false)
  const misplaced = q.items
    .map((item, i) => (item.correct !== starting[i] ? i : -1))
    .filter((i) => i !== -1)
  assert.equal(misplaced.length, 1)
  const i = misplaced[0]
  assert.equal(isCorrect(q, movePlacementItem(q, starting, i, q.items[i].correct)), true)
  assert.deepEqual(emptyAnswer(q), starting)
})
