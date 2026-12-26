import type { Lecture } from '#entities/lecture'
import { createSubject } from './model/subject.ts'
import type { SubjectConfig } from './model/subject.ts'
import type { FixedExamConfig } from './model/exam.ts'

const configs = import.meta.glob<SubjectConfig>('./data/*/subject.json', {
  eager: true,
  import: 'default',
})
const files = import.meta.glob<Lecture>(['./data/*/*.json', '!./data/*/subject.json'], {
  eager: true,
  import: 'default',
})

const exams = import.meta.glob<FixedExamConfig>('./data/*/exams/*.json', {
  eager: true,
  import: 'default',
})

export const subjects = Object.entries(configs)
  .map(([path, config]) => {
    const prefix = path.slice(0, -'subject.json'.length)
    if (prefix !== './data/' + config.id + '/') {
      throw new Error('Subject ID must match its folder: ' + path)
    }
    return createSubject(
      config,
      Object.entries(files)
        .filter(([file]) => file.startsWith(prefix))
        .map(([, lecture]) => lecture),
      Object.entries(exams)
        .filter(([file]) => file.startsWith(prefix + 'exams/'))
        .map(([, exam]) => exam),
    )
  })
  .sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.title.localeCompare(b.title, 'ru'),
  )

export function findSubject(id?: string) {
  return subjects.find((subject) => subject.id === id)
}
