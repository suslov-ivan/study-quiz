import { sectionQuestions } from '#entities/lecture'
import type { Lecture, Question } from '#entities/lecture'
import type { FixedExam } from './exam.ts'

export type TrainingSource = {
  id: string
  title: string
  englishTitle?: string
  questions: Question[]
}

export type TrainingBank = {
  id: string
  questions: Question[]
  sources: TrainingSource[]
}

type Scope = 'topic' | 'collection'

function examSource(exam: FixedExam, topicIds: Set<string>, scope: Scope): TrainingSource {
  const references = new Map(exam.references.map((ref) => [ref.id, ref]))
  const questions = exam.questions.flatMap((question) => {
    const ref = references.get(question.id)
    if (!ref || !topicIds.has(ref.topicId)) {
      return []
    }
    // Use the original training IDs so practice history and retry work across sources.
    const id = scope === 'topic' ? ref.questionId : ref.topicId + '/' + ref.questionId
    return [{ ...question, id }]
  })
  return {
    id: 'exam:' + exam.id,
    title: exam.title,
    englishTitle: exam.englishTitle,
    questions,
  }
}

export function createTrainingBank(
  id: string,
  lectures: Lecture[],
  exams: FixedExam[],
  scope: Scope = 'collection',
): TrainingBank {
  const topicIds = new Set(lectures.map((lecture) => lecture.id))
  return {
    id,
    questions:
      scope === 'topic'
        ? lectures.flatMap((lecture) => lecture.questions)
        : sectionQuestions(lectures),
    sources: exams
      .map((exam) => examSource(exam, topicIds, scope))
      .filter((source) => source.questions.length > 0),
  }
}

export function filterPracticeQuestions(questions: Question[], includePractice: boolean) {
  return includePractice
    ? questions
    : questions.filter((question) => question.source !== 'practice')
}

export function trainingQuestions(
  bank: TrainingBank | undefined,
  sourceId: string,
  includePractice = true,
) {
  const questions =
    bank?.sources.find((source) => source.id === sourceId)?.questions ?? bank?.questions ?? []
  return filterPracticeQuestions(questions, includePractice)
}
