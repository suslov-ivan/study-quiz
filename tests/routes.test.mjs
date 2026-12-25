import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { createSubject, subjectHistoryKey, topicHistoryKey } from '#entities/subject'
import { sectionQuestions } from '#entities/lecture'
import { readHistory, saveAttempt } from '#entities/attempt'
import { buildExam, examGrade } from '../src/features/take-quiz/model/exam.ts'
import {
  subjectPath,
  lecturePath,
  sectionPath,
  examPath,
  trainingPath,
  statisticsPath,
} from '#shared/routes'

function readSubject(id) {
  const directory = new URL('../src/entities/subject/data/' + id + '/', import.meta.url)
  const config = JSON.parse(readFileSync(new URL('subject.json', directory), 'utf8'))
  const topics = readdirSync(directory)
    .filter((file) => file.endsWith('.json') && file !== 'subject.json')
    .map((file) => JSON.parse(readFileSync(new URL(file, directory), 'utf8')))
  return createSubject(config, topics)
}

test('subject routes isolate topics, exams, sections and statistics', () => {
  for (const id of [
    'itis',
    'physical-education',
    'mathematics',
    'physics',
    'russian-history',
    'project-activity',
  ]) {
    assert.equal(subjectPath(id), '/subjects/' + id + '/')
    assert.equal(lecturePath(id, 'one'), subjectPath(id) + 'topics/one/')
    assert.equal(sectionPath(id, 'one'), subjectPath(id) + 'sections/one/')
    assert.equal(examPath(id), subjectPath(id) + 'exam/')
    assert.equal(statisticsPath(id), subjectPath(id) + 'statistics/')
    assert.equal(trainingPath(id), subjectPath(id) + 'training/')
  }
  assert.notEqual(topicHistoryKey('itis', 'one'), topicHistoryKey('physical-education', 'one'))
  assert.notEqual(
    subjectHistoryKey('itis', 'exam'),
    subjectHistoryKey('physical-education', 'exam'),
  )
  assert.notEqual(topicHistoryKey('itis', 'all'), subjectHistoryKey('itis', 'all'))
})

test('the two subject catalogs use explicit sections and retain all topics', () => {
  const itis = readSubject('itis')
  const pe = readSubject('physical-education')
  assert.equal(itis.lectures.length, 15)
  assert.deepEqual(
    itis.groups.map((group) => group.id),
    ['1', '2', '3', '4', '5'],
  )
  assert.equal(itis.groups.flatMap((group) => group.lectures).length, 15)
  assert.equal(pe.lectures.length, 7)
  assert.equal(pe.groups.length, 1)
  assert.equal(pe.groups[0].id, undefined)
  for (const subject of [itis, pe]) {
    const questions = sectionQuestions(subject.lectures)
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  }
})

test('Russian history follows the eight course sections and 26 numbered topics', () => {
  const history = readSubject('russian-history')
  const topicIds = (numbers) => numbers.map((n) => 'topic-' + n)
  const range = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i)
  assert.equal(history.lectures.length, 26)
  assert.deepEqual(
    history.lectures.map((lecture) => lecture.id),
    topicIds(range(1, 26)),
  )
  assert.deepEqual(
    history.groups.map((group) => group.id),
    range(1, 8).map(String),
  )
  assert.deepEqual(
    history.groups.map((group) => group.lectures.map((lecture) => lecture.id)),
    [[1], [2], [3, 4], range(5, 8), range(9, 12), range(13, 17), range(18, 25), [26]].map(topicIds),
  )
  for (const group of history.groups) {
    for (const lecture of group.lectures) {
      assert.equal(lecture.topic, group.title)
      assert.match(lecture.title, new RegExp('^Тема ' + lecture.order + '\\. '))
    }
  }
})

test('a new subject can have optional sections and optional exam rules', () => {
  const topics = [
    { id: 'a', title: 'Alpha', questions: [] },
    { id: 'b', title: 'Beta', questions: [] },
  ]
  const config = {
    id: 'math',
    title: 'Mathematics',
    sections: [{ id: 'algebra', title: 'Algebra', lectureIds: ['a'] }],
  }
  const subject = createSubject(config, topics)
  assert.equal(subject.exam, undefined)
  assert.deepEqual(
    subject.groups.map((group) => group.lectures.map((lecture) => lecture.id)),
    [['a'], ['b']],
  )
  assert.throws(() =>
    createSubject(
      { ...config, sections: [{ id: 'algebra', title: 'Algebra', lectureIds: ['missing'] }] },
      topics,
    ),
  )
  assert.throws(() => createSubject(config, [...topics, topics[0]]))
})

test('custom exam rules change question count and grade without changing quiz logic', () => {
  const rules = { questions: 5, maxScore: 20, passScore: 12 }
  const subject = readSubject('physical-education')
  const questions = buildExam(subject.lectures.slice(0, 3), rules)
  assert.equal(questions.length, 5)
  assert.equal(new Set(questions.map((question) => question.id.split('/')[0])).size, 3)
  assert.deepEqual(examGrade(3, rules), { points: 12, passed: true })
  assert.equal(examGrade(2, rules).passed, false)
})

test('subject-specific history prevents collisions', (t) => {
  const items = new Map()
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, value),
    },
    configurable: true,
  })
  t.after(() => {
    if (old) {
      Object.defineProperty(globalThis, 'localStorage', old)
    } else {
      delete globalThis.localStorage
    }
  })
  const attempt = { score: 1, total: 1, missed: [], mode: 'study' }
  const itis = topicHistoryKey('itis', 'same')
  const pe = topicHistoryKey('physical-education', 'same')
  assert.equal(saveAttempt(itis, attempt), true)
  assert.deepEqual(readHistory(itis), [attempt])
  assert.deepEqual(readHistory(pe), [])
})

test('new subject configs are discoverable and empty subjects are supported', () => {
  for (const id of ['mathematics', 'physics', 'russian-history', 'project-activity']) {
    assert.equal(readSubject(id).id, id)
  }
  const empty = createSubject({ id: 'example', title: 'Example', sections: [] }, [])
  assert.deepEqual(empty.lectures, [])
  assert.deepEqual(empty.groups, [])
  assert.deepEqual(sectionQuestions(empty.lectures), [])
  assert.equal(empty.exam, undefined)
})
