import type { Answer, Question } from './types.ts'

function normalize(text: string) {
  return text.normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё', 'е')
    .trim().replace(/[.!?]+$/u, '').trim().replace(/\s+/gu, ' ')
}

export function isCorrect(question: Question, answer: Answer | null) {
  if (answer === null) return false
  switch (question.type) {
    case 'single': return typeof answer === 'string' &&
      (answer === question.correct || question.alternatives?.includes(answer) === true)
    case 'multiple': return Array.isArray(answer) && new Set(answer).size === question.correct.length &&
      answer.length === question.correct.length && question.correct.every(id => answer.includes(id))
    case 'matching': return Array.isArray(answer) && answer.length === question.pairs.length &&
      question.pairs.every((pair, index) => pair.correct === answer[index])
    case 'text': return typeof answer === 'string' &&
      question.accepted.some(value => normalize(value) === normalize(answer))
  }
}

export function describeAnswer(question: Question, answer: Answer | null) {
  if (answer === null) return ''
  if (question.type === 'text') return typeof answer === 'string' ? answer.trim() : ''
  if (question.type === 'matching') {
    if (!Array.isArray(answer)) return ''
    return question.pairs.map((pair, index) => {
      const id = answer[index]
      const label = question.choices?.find(option => option.id === id)?.label ?? id
      return pair.label + ' — ' + (label || '…')
    }).join(', ')
  }
  const ids = Array.isArray(answer) ? answer : [answer]
  return question.options.filter(option => ids.includes(option.id)).map(option => option.label).join(', ')
}

export function correctAnswer(question: Question) {
  if (question.type === 'text') return question.accepted[0]
  if (question.type === 'matching') return describeAnswer(question, question.pairs.map(pair => pair.correct))
  if (question.type === 'single' && question.alternatives) {
    return [question.correct, ...question.alternatives]
      .map(id => describeAnswer(question, id)).join(' / ')
  }
  if (question.type === 'single' && question.alternatives) {
    return [question.correct, ...question.alternatives]
      .map(id => describeAnswer(question, id)).join(' / ')
  }
  return describeAnswer(question, question.correct)
}
