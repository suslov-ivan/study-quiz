import type { Attempt } from '#entities/attempt'
import type { SubjectSection } from '#entities/subject'

export const topicFilters = ['allTopics', 'notAttempted', 'attempted'] as const
export type TopicFilter = (typeof topicFilters)[number]
export type TopicHistories = ReadonlyMap<string, readonly Attempt[]>

export type CatalogGroup = SubjectSection & { hasQuestions: boolean }

function normalizeSearch(text: string) {
  return text.toLocaleLowerCase().replaceAll('ё', 'е').trim()
}

export function filterCatalogGroups(
  groups: readonly SubjectSection[],
  histories: TopicHistories,
  search: string,
  filter: TopicFilter,
): CatalogGroup[] {
  const query = normalizeSearch(search)

  return groups
    .map((group) => ({
      ...group,
      hasQuestions: group.lectures.some((lecture) => lecture.questions.length > 0),
      lectures: group.lectures.filter((lecture) => {
        const attempted = Boolean(histories.get(lecture.id)?.length)
        if (filter === 'notAttempted' && attempted) {
          return false
        }
        if (filter === 'attempted' && !attempted) {
          return false
        }

        const searchableText = [
          lecture.title,
          lecture.topic,
          lecture.english?.title,
          lecture.english?.topic,
          group.title,
          group.englishTitle,
        ]
          .filter(Boolean)
          .join(' ')

        return normalizeSearch(searchableText).includes(query)
      }),
    }))
    .filter((group) => group.lectures.length > 0)
}
