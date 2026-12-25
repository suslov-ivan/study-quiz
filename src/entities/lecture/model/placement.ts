import type { PlacementQuestion } from './types.ts'

export function movePlacementItem(
  question: PlacementQuestion,
  answer: string[],
  index: number,
  target: string,
): string[] {
  if (!Number.isInteger(index) || index < 0 || index >= question.items.length) {
    return answer
  }
  const zone = question.zones.find((item) => item.id === target)
  if (target && !zone) {
    return answer
  }
  const next = question.items.map((item, i) => answer[i] ?? item.initial ?? '')
  if (next[index] === target) {
    return next
  }
  const occupants = next.flatMap((value, i) => (value === target && i !== index ? [i] : []))
  if (target && zone?.capacity && occupants.length >= zone.capacity) {
    if (zone.capacity !== 1) {
      return next
    }
    next[occupants[0]] = ''
  }
  next[index] = target
  return next
}

export function cardFits(question: PlacementQuestion, index: number, zone: string): boolean {
  const item = question.items[index]
  return question.items.some(
    (candidate) =>
      candidate.label === item.label &&
      candidate.image === item.image &&
      candidate.correct === zone,
  )
}
