import type { Question } from './types.ts'

function explanationOptions(question: Question) {
  if (question.type === 'placement') {
    return question.zones.flatMap((zone) =>
      question.items.filter((item) => item.correct === zone.id),
    )
  }
  if (question.type === 'matching') {
    return question.choices ?? []
  }
  return 'options' in question ? question.options : []
}

export function questionExplanation(question: Question) {
  return [...explanationOptions(question).map((option) => option.explanation), question.explanation]
    .filter(Boolean)
    .join('\n\n')
}
