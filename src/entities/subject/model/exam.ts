import type { Lecture, Question } from '#entities/lecture'

export type ExamRules = { questions: number; maxScore: number; passScore: number }
export type ExamWeights = Record<string, number>

export type ExamQuestionRef = {
  id: string
  topicId: string
  questionId: string
  weight: number
  // Optional ordered selection of option IDs or cards in a one-to-one placement table.
  selection?: string[]
}

export type FixedExamConfig = {
  id: string
  title: string
  englishTitle?: string
  rules: Omit<ExamRules, 'questions'>
  questions: ExamQuestionRef[]
}

export type FixedExam = Omit<FixedExamConfig, 'rules' | 'questions'> & {
  rules: ExamRules
  weights: ExamWeights
  references: readonly ExamQuestionRef[]
  questions: Question[]
}

export function validExamRules(rules: ExamRules) {
  return (
    Number.isInteger(rules.questions) &&
    rules.questions > 0 &&
    Number.isFinite(rules.maxScore) &&
    rules.maxScore > 0 &&
    Number.isFinite(rules.passScore) &&
    rules.passScore >= 0 &&
    rules.passScore <= rules.maxScore
  )
}

function selectById<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  if (byId.size !== items.length || !ids.length || new Set(ids).size !== ids.length) {
    throw new Error('Invalid selection')
  }
  return ids.map((id) => {
    const item = byId.get(id)
    if (!item) {
      throw new Error('Unknown selected ID: ' + id)
    }
    return item
  })
}

type TableQuestion = Extract<Question, { type: 'placement' }>

function hasOneToOneZones(question: TableQuestion, zoneIds: Set<string>) {
  const targets = new Set(question.items.map((item) => item.correct))
  return (
    question.zones.length === zoneIds.size &&
    question.items.length === zoneIds.size &&
    targets.size === zoneIds.size &&
    question.items.every((item) => !item.initial && zoneIds.has(item.correct)) &&
    question.zones.every((zone) => !zone.parent && zone.capacity === 1)
  )
}

function hasOneToOneRows(rows: NonNullable<TableQuestion['rows']>, zoneIds: Set<string>) {
  const [header, ...body] = rows
  if (!header || body.length !== zoneIds.size || header.some((cell) => 'zone' in cell)) {
    return false
  }
  const rowZones = body.map((row) => row.flatMap((cell) => ('zone' in cell ? [cell.zone] : [])))
  return (
    rowZones.every((zones) => zones.length === 1 && zoneIds.has(zones[0])) &&
    new Set(rowZones.flat()).size === zoneIds.size
  )
}

function selectPlacement(question: TableQuestion, ids: string[]): Question {
  // Only flat one-to-one tables can be shortened without redefining their rules.
  const zoneIds = new Set(question.zones.map((zone) => zone.id))
  if (
    question.layout !== 'table' ||
    !question.rows ||
    !hasOneToOneZones(question, zoneIds) ||
    !hasOneToOneRows(question.rows, zoneIds)
  ) {
    throw new Error('Selection requires a one-to-one placement table')
  }

  const items = selectById(question.items, ids)
  const selectedZones = new Set(items.map((item) => item.correct))
  return {
    ...question,
    items,
    zones: question.zones.filter((zone) => selectedZones.has(zone.id)),
    rows: question.rows.filter((row) =>
      row.every((cell) => !('zone' in cell) || selectedZones.has(cell.zone)),
    ),
  }
}

function selectQuestion(question: Question, selection?: string[]): Question {
  if (!selection) {
    return question
  }
  if (question.type === 'placement') {
    return selectPlacement(question, selection)
  }
  if (question.type !== 'single' && question.type !== 'multiple') {
    throw new Error('Selection is not supported for question type: ' + question.type)
  }

  const correct =
    question.type === 'single'
      ? [question.correct, ...(question.alternatives ?? [])]
      : question.correct
  const options = selectById(question.options, selection)
  if (options.length < 2 || !correct.every((id) => selection.includes(id))) {
    throw new Error('Selection must include all correct options and at least two options')
  }
  return { ...question, options }
}

export function resolveFixedExam(
  config: FixedExamConfig,
  lectures: Map<string, Lecture>,
): FixedExam {
  const rules = { ...config.rules, questions: config.questions.length }
  if (!config.title.trim() || !validExamRules(rules)) {
    throw new Error('Invalid exam rules: ' + config.id)
  }

  const ids = new Set<string>()
  const bankIds = new Set<string>()
  const questions = config.questions.map((ref) => {
    const reference = ref.topicId + '/' + ref.questionId
    if (
      !ref.id.trim() ||
      ids.has(ref.id) ||
      bankIds.has(reference) ||
      !Number.isFinite(ref.weight) ||
      ref.weight < 0
    ) {
      throw new Error('Invalid or duplicate exam question: ' + config.id + '/' + ref.id)
    }
    const matches = lectures
      .get(ref.topicId)
      ?.questions.filter((question) => question.id === ref.questionId)
    if (matches?.length !== 1) {
      throw new Error('Unknown or ambiguous exam question: ' + reference)
    }
    ids.add(ref.id)
    bankIds.add(reference)
    return { ...selectQuestion(matches[0], ref.selection), id: ref.id }
  })

  const weights = Object.fromEntries(config.questions.map((ref) => [ref.id, ref.weight]))
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0)
  if (!Number.isFinite(total) || total <= 0) {
    throw new Error('Invalid exam weights: ' + config.id)
  }

  return {
    id: config.id,
    title: config.title,
    englishTitle: config.englishTitle,
    rules,
    questions,
    weights,
    references: config.questions,
  }
}
