import type { Lecture } from '#entities/lecture'
import { resolveFixedExam, validExamRules } from './exam.ts'
import type { ExamRules, FixedExam, FixedExamConfig } from './exam.ts'

export type SectionConfig = {
  id: string
  title: string
  englishTitle?: string
  lectureIds: string[]
}
export type SubjectConfig = {
  id: string
  title: string
  englishTitle?: string
  order?: number
  icon?: 'book' | 'monitor' | 'activity' | 'calculator' | 'atom' | 'landmark' | 'clipboard'
  sections?: SectionConfig[]
  exam?: ExamRules
}
export type SubjectSection = {
  id?: string
  title: string
  englishTitle?: string
  lectures: Lecture[]
}
export type Subject = SubjectConfig & {
  lectures: Lecture[]
  groups: SubjectSection[]
  fixedExams: FixedExam[]
}

export function createSubject(
  config: SubjectConfig,
  lectures: Lecture[],
  examConfigs: FixedExamConfig[] = [],
): Subject {
  const validId = (id: string) => /^[a-z0-9-]+$/.test(id)
  if (!validId(config.id) || !config.title.trim()) {
    throw new Error('Invalid subject: ' + config.id)
  }
  const ordered = [...lectures].sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.title.localeCompare(b.title, 'ru'),
  )
  const byId = new Map(ordered.map((lecture) => [lecture.id, lecture]))
  if (byId.size !== lectures.length || lectures.some((lecture) => !validId(lecture.id))) {
    throw new Error('Invalid or duplicate topic ID in ' + config.id)
  }
  const assigned = new Set<string>()
  const sectionIds = new Set<string>()
  const groups: SubjectSection[] = (config.sections ?? []).map((section) => {
    if (!validId(section.id) || sectionIds.has(section.id) || !section.lectureIds.length) {
      throw new Error('Invalid or duplicate section ID in ' + config.id)
    }
    sectionIds.add(section.id)
    const items = section.lectureIds.map((id) => {
      const lecture = byId.get(id)
      if (!lecture || assigned.has(id)) {
        throw new Error('Invalid section topic: ' + config.id + '/' + id)
      }
      assigned.add(id)
      return lecture
    })
    return {
      id: section.id,
      title: section.title,
      englishTitle: section.englishTitle,
      lectures: items,
    }
  })
  const ungrouped = ordered.filter((lecture) => !assigned.has(lecture.id))
  if (ungrouped.length) {
    groups.push({ title: '', lectures: ungrouped })
  }
  if (config.exam && !validExamRules(config.exam)) {
    throw new Error('Invalid exam rules: ' + config.id)
  }
  const examIds = new Set(['classic'])
  const fixedExams = examConfigs.map((exam) => {
    if (!config.exam || !validId(exam.id) || examIds.has(exam.id)) {
      throw new Error('Invalid or duplicate exam variant: ' + config.id + '/' + exam.id)
    }
    examIds.add(exam.id)
    return resolveFixedExam(exam, byId)
  })
  return { ...config, lectures: ordered, groups, fixedExams }
}

export function subjectHistoryKey(subjectId: string, bank: string) {
  return subjectId + ':' + bank
}

export function examVariantHistoryKey(historyKey: string, variantId: string) {
  return historyKey + ':' + variantId
}

export function topicHistoryKey(subjectId: string, topicId: string) {
  return subjectHistoryKey(subjectId, 'topic:' + topicId)
}
