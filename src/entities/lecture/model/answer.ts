import type { Answer, PlacementQuestion, Question } from './types.ts'

function trimTerminalPunctuation(text: string) {
  let end = text.length
  while (end > 0 && '.!?'.includes(text.charAt(end - 1))) {
    end--
  }
  return text.slice(0, end)
}

function normalize(text: string) {
  const normalized = text.normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
  return trimTerminalPunctuation(normalized).trim().replace(/\s+/gu, ' ')
}

// Compare plain decimal numbers only; do not coerce units, formulas or empty strings.
const isDecimal = (value: string) => /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value.trim())
const decimal = (value: string) => Number(value.trim().replace(',', '.'))

// Identical cards (e.g. two copies of the same country) may be exchanged.
function placementSignature(question: PlacementQuestion, answer: string[]) {
  const counts = new Map<string, number>()
  question.items.forEach((item, index) => {
    const key = JSON.stringify([answer[index], item.label, item.image ?? ''])
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })
  return counts
}

export function isCorrect(question: Question, answer: Answer | null) {
  if (answer === null) {
    return false
  }
  switch (question.type) {
    case 'single':
      return (
        typeof answer === 'string' &&
        (answer === question.correct || question.alternatives?.includes(answer) === true)
      )
    case 'strike':
    case 'dropdown':
      return typeof answer === 'string' && answer === question.correct
    case 'placement': {
      if (
        !Array.isArray(answer) ||
        answer.length !== question.items.length ||
        !answer.every((id) => question.zones.some((zone) => zone.id === id))
      ) {
        return false
      }
      const expected = placementSignature(
        question,
        question.items.map((item) => item.correct),
      )
      const actual = placementSignature(question, answer)
      return (
        actual.size === expected.size &&
        [...expected].every(([key, count]) => actual.get(key) === count)
      )
    }
    case 'multiple':
      return (
        Array.isArray(answer) &&
        new Set(answer).size === question.correct.length &&
        answer.length === question.correct.length &&
        question.correct.every((id) => answer.includes(id))
      )
    case 'matching':
      return (
        Array.isArray(answer) &&
        answer.length === question.pairs.length &&
        question.pairs.every((pair, index) => pair.correct === answer[index])
      )
    case 'text':
      return (
        typeof answer === 'string' &&
        question.accepted.some(
          (value) =>
            normalize(value) === normalize(answer) ||
            (isDecimal(value) && isDecimal(answer) && decimal(value) === decimal(answer)),
        )
      )
  }
}

export function describeAnswer(question: Question, answer: Answer | null) {
  if (answer === null) {
    return ''
  }
  if (question.type === 'text') {
    return typeof answer === 'string' ? answer.trim() : ''
  }
  if (question.type === 'placement') {
    if (!Array.isArray(answer)) {
      return ''
    }
    return question.zones
      .map((zone) => {
        const labels = question.items
          .filter((_, i) => answer[i] === zone.id)
          .map((item) => item.label)
        return zone.label + ' — ' + (labels.join('; ') || '…')
      })
      .join('\n')
  }
  if (question.type === 'matching') {
    if (!Array.isArray(answer)) {
      return ''
    }
    return question.pairs
      .map((pair, index) => {
        const id = answer[index]
        const label = question.choices?.find((option) => option.id === id)?.label ?? id
        return pair.label + ' — ' + (label || '…')
      })
      .join(', ')
  }
  const ids = Array.isArray(answer) ? answer : [answer]
  return question.options
    .filter((option) => ids.includes(option.id))
    .map((option) => option.label)
    .join(', ')
}

export function correctAnswer(question: Question) {
  if (question.type === 'text') {
    return question.accepted[0]
  }
  if (question.type === 'placement') {
    return describeAnswer(
      question,
      question.items.map((item) => item.correct),
    )
  }
  if (question.type === 'matching') {
    return describeAnswer(
      question,
      question.pairs.map((pair) => pair.correct),
    )
  }
  if (question.type === 'single' && question.alternatives) {
    return [question.correct, ...question.alternatives]
      .map((id) => describeAnswer(question, id))
      .join(' / ')
  }
  return describeAnswer(question, question.correct)
}
