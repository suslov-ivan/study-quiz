import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { correctAnswer, isCorrect, sectionQuestions } from '#entities/lecture'
import { createSubject } from '#entities/subject'
import { prepare, summarize } from '../src/features/take-quiz/model/session.ts'

const directory = new URL('../src/entities/subject/data/physics/', import.meta.url)
const load = (name) => JSON.parse(readFileSync(new URL(name, directory), 'utf8'))
const subject = createSubject(
  load('subject.json'),
  readdirSync(directory)
    .filter((name) => /^topic-\d+\.json$/.test(name))
    .map(load),
)
const questions = sectionQuestions(subject.lectures)
const key = (q) => (q.type === 'text' ? q.accepted[0] : q.correct)

test('physics covers all 17 lectures with source and practice questions but no assumed exam rules', () => {
  assert.deepEqual(
    subject.groups.map((group) => group.lectures.length),
    [5, 3, 4, 2, 3],
  )
  assert.equal(subject.lectures.length, 17)
  assert.equal(subject.exam, undefined)
  assert.equal(questions.length, 299)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  const types = {},
    sources = {}
  const signatures = new Set()
  for (const q of questions) {
    assert.ok(q.prompt.trim() && q.explanation.trim(), q.id)
    const signature = JSON.stringify([
      q.promptParts ?? q.prompt,
      q.options?.map((o) => o.parts ?? o.label),
    ])
    assert.ok(!signatures.has(signature), q.id)
    signatures.add(signature)
    types[q.type] = (types[q.type] ?? 0) + 1
    sources[q.source] = (sources[q.source] ?? 0) + 1
    if (q.source === 'practice') {
      assert.equal(q.outsideControlTest, true)
    } else {
      assert.equal(q.outsideControlTest, undefined)
    }
    if (q.type === 'text') {
      assert.ok(q.accepted.length && q.accepted.every((v) => v.trim()))
    } else {
      assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length)
      assert.ok(q.options.every((o) => o.label.trim()))
      assert.ok(
        (Array.isArray(q.correct) ? q.correct : [q.correct]).every((id) =>
          q.options.some((o) => o.id === id),
        ),
        q.id,
      )
    }
  }
  assert.deepEqual(types, { single: 257, text: 26, multiple: 16 })
  assert.deepEqual(sources, { 'course-test': 152, 'adapted-test': 35, practice: 112 })
  for (const lecture of subject.lectures) {
    assert.ok(
      lecture.questions.some((q) => q.source === 'practice'),
      lecture.id,
    )
  }
  for (const lecture of subject.lectures) {
    assert.ok(lecture.questions.length >= 12, lecture.id)
  }
})

test('remaining diagrams are referenced and present, with accessible labels and dimensions', () => {
  const paths = new Set()
  for (const q of questions) {
    for (const part of [
      ...(q.promptParts ?? []),
      ...(q.options ?? []).flatMap((o) => o.parts ?? []),
    ]) {
      if ('text' in part) {
        assert.ok(part.text.trim(), q.id)
      } else {
        assert.match(part.image, /^figures\/physics\/[a-f0-9]{14}\.(png|jpg|gif)$/)
        assert.ok(part.alt.trim() && part.width > 0 && part.height > 0, q.id)
        assert.ok(
          readFileSync(new URL('../public/' + part.image, import.meta.url)).length > 0,
          part.image,
        )
        paths.add(part.image)
      }
    }
  }
  assert.equal(paths.size, 158)
  const assets = readdirSync(new URL('../public/figures/physics/', import.meta.url))
  assert.deepEqual(assets.sort(), [...paths].map((path) => path.split('/').at(-1)).sort())
  for (const q of questions) {
    assert.ok(!q.prompt.includes('[рисунок или формула]'), q.id)
    assert.ok(
      (q.options ?? []).every((o) => !o.label.includes('[рисунок или формула')),
      q.id,
    )
    if (q.promptParts) {
      assert.ok(
        q.promptParts.some((p) => 'image' in p),
        q.id,
      )
    }
    for (const o of q.options ?? []) {
      if (o.parts) {
        assert.ok(
          o.parts.some((p) => 'image' in p),
          q.id,
        )
      }
    }
  }
})

test('converted formulas use LaTeX in questions, choices and answer feedback', () => {
  const newton = questions.find((q) => q.id === 'topic-1/test-1-8')
  assert.deepEqual(
    newton.options.map((o) => o.label),
    [
      '$\\vec{F} = m\\vec{a}$',
      '$\\sum_{i} \\vec{F}_{i} = m\\vec{a}$',
      '$\\vec{F} dt = d(m\\vec{v})$',
      '$|\\vec{F}_{12}| = |\\vec{F}_{21}|$',
    ],
  )
  assert.ok(newton.options.every((o) => !o.parts))
  assert.equal(correctAnswer(newton), '$\\vec{F} dt = d(m\\vec{v})$')
  const acceleration = questions.find((q) => q.id === 'topic-1/test-1-21')
  assert.ok(acceleration.prompt.includes('$\\vec{F}$'))
  assert.equal(acceleration.promptParts, undefined)
  const interaction = questions.find((q) => q.id === 'topic-1/test-1-25')
  assert.ok(interaction.promptParts[0].text.includes('$\\vec{F}_{12}$'))
  assert.ok(interaction.promptParts[0].text.includes('$\\vec{F}_{21}$'))
  assert.equal(interaction.promptParts.filter((p) => 'image' in p).length, 1)
  const derivatives = questions.find((q) => q.id.endsWith('/test-3-8'))
  assert.deepEqual(
    derivatives.options.map((o) => o.label),
    [
      '$\\frac{d\\vec{\\varphi}}{dt}$',
      '$\\frac{d\\vec{r}}{dt}$',
      '$\\frac{d\\vec{\\omega}}{dt}$',
      '$\\frac{d\\vec{v}}{dt}$',
    ],
  )
  assert.ok(derivatives.options.every((o) => !o.parts))
  const carnot = questions.find((q) => q.id.endsWith('/test-5-2'))
  assert.ok(carnot.prompt.includes('$\\eta = 1 - \\frac{T_{2}}{T_{1}}$'))
  assert.equal(carnot.promptParts, undefined)
})

test('all physics keys are valid in topic, section and shuffled whole-subject quizzes', () => {
  const perSection = subject.groups.flatMap((group) => sectionQuestions(group.lectures))
  assert.deepEqual(perSection.map((q) => q.id).sort(), questions.map((q) => q.id).sort())
  const topics = subject.lectures.flatMap((lecture) => sectionQuestions([lecture]))
  assert.deepEqual(topics.map((q) => q.id).sort(), questions.map((q) => q.id).sort())
  const shuffled = prepare(questions, true, true)
  for (const q of shuffled) {
    assert.ok(isCorrect(q, key(q)), q.id)
    assert.ok(correctAnswer(q).trim(), q.id)
    assert.equal(isCorrect(q, null), false)
  }
  assert.equal(summarize(shuffled, shuffled.map(key), 'study').score, questions.length)
  assert.equal(prepare(questions, true, true, 30).length, 30)
})

test('the physics bank targets formulas and concepts without numeric computation', () => {
  const theory = questions.filter((q) => q.id.includes('/theory-'))
  assert.equal(theory.length, 101)
  for (const q of theory) {
    assert.ok(q.type === 'single' || q.type === 'multiple', q.id)
    assert.equal(q.source, 'practice', q.id)
    assert.equal(q.outsideControlTest, true, q.id)
    assert.ok(q.explanation.length >= 80, q.id)
  }
  for (const q of questions) {
    assert.doesNotMatch(
      q.prompt,
      /округлите|ответ округл|во сколько раз|введите ответ в|рассчитайте, чему/iu,
      q.id,
    )
    if (
      q.type === 'text' &&
      q.accepted.some((answer) => /^[+-]?\d+(?:[.,]\d+)?$/.test(answer.trim()))
    ) {
      // A diagram index is a choice label, not a numerical calculation.
      assert.ok(
        q.promptParts?.some((p) => 'image' in p),
        q.id,
      )
      assert.match(q.prompt, /рисун|график|цифр|номер|положен|участ|процесс/iu, q.id)
      assert.ok(
        q.accepted.every((answer) => /^[1-9]$/.test(answer)),
        q.id,
      )
    }
  }
})
