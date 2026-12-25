export type MathTextPart =
  { kind: 'text'; value: string } | { kind: 'math'; value: string; display: boolean }

// Escaped dollars and unmatched delimiters remain ordinary text.
export function splitMathText(text: string): MathTextPart[] {
  const parts: MathTextPart[] = []
  const delimiters = [...text.matchAll(/\\.|(\$\$|\$)/gu)].filter((match) => match[1])
  let start = 0

  function appendText(end: number) {
    if (end > start) {
      parts.push({ kind: 'text', value: text.slice(start, end).replaceAll('\\$', '$') })
    }
  }

  let index = 0
  while (index + 1 < delimiters.length) {
    const open = delimiters[index]
    const close = delimiters[index + 1]
    index++
    const value = text.slice(open.index + open[0].length, close.index)
    if (open[0] !== close[0] || !value.trim()) {
      continue
    }
    appendText(open.index)
    parts.push({ kind: 'math', value, display: open[0] === '$$' })
    start = close.index + close[0].length
    index++
  }

  appendText(text.length)
  return parts
}

export function mathKey(value: string, display: boolean) {
  return JSON.stringify([value, display])
}
