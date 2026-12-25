import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { mathKey, splitMathText } from '#shared/lib/mathText'
import { renderFormula } from '../scripts/math-renderer.mjs'

const sourceDirectory = new URL('../src/entities/subject/data/', import.meta.url)

function collectFormulas(value, formulas) {
  if (typeof value === 'string') {
    for (const part of splitMathText(value)) {
      if (part.kind === 'math') {
        formulas.set(mathKey(part.value, part.display), part)
      }
    }
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) {
      collectFormulas(item, formulas)
    }
  }
}

test('math text separates inline and display formulas without changing ordinary text', () => {
  assert.deepEqual(splitMathText('Force $F=ma$ and $$E=mc^2$$, 123.'), [
    { kind: 'text', value: 'Force ' },
    { kind: 'math', value: 'F=ma', display: false },
    { kind: 'text', value: ' and ' },
    { kind: 'math', value: 'E=mc^2', display: true },
    { kind: 'text', value: ', 123.' },
  ])
  assert.deepEqual(splitMathText('Price \\$100; incomplete $x'), [
    { kind: 'text', value: 'Price $100; incomplete $x' },
  ])
  assert.deepEqual(splitMathText('Ordinary text 123'), [
    { kind: 'text', value: 'Ordinary text 123' },
  ])
  assert.deepEqual(splitMathText(''), [])
})

test('inline expressions retain all terms, including the right-hand side', async () => {
  const letter = await renderFormula('I')
  const product = await renderFormula('I = qt')
  const fraction = await renderFormula('I = \\frac{U}{R}')
  const equation = await renderFormula('F = ma')
  const otherEquation = await renderFormula('F = qE')

  assert.match(product.svg, /data-c="3D"/)
  assert.match(fraction.svg, /data-mml-node="mfrac"/)
  assert.match(fraction.svg, /data-c="3D"/)
  assert.ok(Number.parseFloat(product.width) > Number.parseFloat(letter.width))
  assert.notEqual(product.svg, fraction.svg)
  assert.notEqual(equation.svg, otherEquation.svg)
})

test('MathJax produces vector paths for every formula in every subject without font files', async () => {
  const formulas = new Map()
  for (const name of readdirSync(sourceDirectory, { recursive: true })) {
    if (name.endsWith('.json')) {
      collectFormulas(
        JSON.parse(readFileSync(new URL(name.replaceAll('\\', '/'), sourceDirectory), 'utf8')),
        formulas,
      )
    }
  }
  assert.ok(formulas.size >= 600)
  for (const { value, display } of formulas.values()) {
    const result = await renderFormula(value, display)
    assert.match(result.svg, /^<svg\b/, value)
    assert.match(result.svg, /<path\b/, value)
    assert.doesNotMatch(result.svg, /<text\b|<merror\b|data-mml-node="merror"/, value)
    assert.match(result.width, /^\d+(?:\.\d+)?ex$/, value)
    assert.match(result.height, /^\d+(?:\.\d+)?ex$/, value)
    if (value.includes('=')) {
      assert.match(result.svg, /data-c="3D"/, value)
    }
    if (value.includes('\\frac')) {
      assert.match(result.svg, /data-mml-node="mfrac"/, value)
    }
  }
})

test('invalid TeX fails rendering rather than silently displaying an error', async () => {
  await assert.rejects(renderFormula('\\frac{1}'), /Missing|argument/i)
})

test('the app no longer uses a special math font for ordinary text', () => {
  const stylesheet = readFileSync(new URL('../src/app/App.module.scss', import.meta.url), 'utf8')
  assert.doesNotMatch(stylesheet, /Study Math|DejaVuSans|@font-face/)
  assert.match(
    stylesheet,
    /:global\(body\)\s*\{[^}]*font:[^}]*'Segoe UI',\s*system-ui,\s*sans-serif/,
  )
})
