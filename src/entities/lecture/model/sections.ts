import type { Lecture, Question } from './types.ts'

export function sectionHistoryKey(sectionId: string) {
  return 'section:' + sectionId
}

export function sectionQuestions(lectures: Lecture[]): Question[] {
  return lectures.flatMap((lecture) =>
    lecture.questions.map((question) => ({
      ...question,
      id: lecture.id + '/' + question.id,
    })),
  )
}
