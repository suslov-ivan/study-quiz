import type { Lecture, Question } from '#entities/lecture'
import type { Attempt } from '#entities/attempt'
import type { ExamRules, ExamWeights } from '#entities/subject'
import { shuffle } from '#shared/lib/shuffle'

function examLectures(lectures: Lecture[]) {
  return lectures.filter((lecture) => !lecture.demo)
}

export function canBuildExam(lectures: Lecture[], rules: ExamRules) {
  const included = examLectures(lectures)
  return (
    included.length > 0 &&
    included.length <= rules.questions &&
    included.every((lecture) => lecture.questions.length > 0) &&
    included.reduce((total, lecture) => total + lecture.questions.length, 0) >= rules.questions
  )
}

export function buildExam(lectures: Lecture[], rules: ExamRules): Question[] {
  if (!canBuildExam(lectures, rules)) {
    return []
  }

  const banks = shuffle(examLectures(lectures)).map((lecture) =>
    shuffle(lecture.questions).map((question) => ({
      ...question,
      id: lecture.id + '/' + question.id,
    })),
  )

  const selection: Question[] = []
  const maxRounds = banks.reduce((max, bank) => Math.max(max, bank.length), 0)
  for (let round = 0; round < maxRounds && selection.length < rules.questions; round++) {
    for (const bank of banks) {
      if (bank[round]) {
        selection.push(bank[round])
      }
      if (selection.length === rules.questions) {
        break
      }
    }
  }

  return shuffle(selection)
}

export function examWeightTotal(weights: ExamWeights) {
  return Object.values(weights).reduce((total, weight) => total + weight, 0)
}

export function examAttemptGrade(attempt: Attempt, rules: ExamRules, weights?: ExamWeights) {
  if (!weights) {
    return { ...examGrade(attempt.score, rules), rawPoints: undefined, rawMax: undefined }
  }
  const missed = new Set(attempt.missed)
  const rawMax = examWeightTotal(weights)
  const rawPoints = Object.entries(weights).reduce(
    (sum, [id, weight]) => sum + (missed.has(id) ? 0 : weight),
    0,
  )
  return {
    ...examGrade(rawPoints, { ...rules, questions: rawMax }),
    rawPoints,
    rawMax,
  }
}

export function examGrade(correct: number, rules: ExamRules) {
  return {
    points: (correct * rules.maxScore) / rules.questions,
    passed: correct * rules.maxScore >= rules.passScore * rules.questions,
  }
}
