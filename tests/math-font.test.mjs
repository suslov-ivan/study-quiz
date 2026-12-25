import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const font = readFileSync(new URL('../src/shared/assets/fonts/DejaVuSans.ttf', import.meta.url))
const stylesheet = readFileSync(new URL('../src/app/App.module.scss', import.meta.url), 'utf8')

// TrueType Unicode cmap: check actual glyph IDs, not just the font's declared name.
function unicodeCmaps(buffer) {
  const count = buffer.readUInt16BE(4)
  for (let i = 0; i < count; i++) {
    const record = 12 + i * 16
    if (buffer.toString('ascii', record, record + 4) !== 'cmap') {
      continue
    }
    const table = buffer.subarray(
      buffer.readUInt32BE(record + 8),
      buffer.readUInt32BE(record + 8) + buffer.readUInt32BE(record + 12),
    )
    const subtables = []
    for (let j = 0; j < table.readUInt16BE(2); j++) {
      const pos = 4 + j * 8
      const platform = table.readUInt16BE(pos)
      if (platform !== 0 && platform !== 3) {
        continue
      }
      const start = table.readUInt32BE(pos + 4)
      subtables.push(table.subarray(start))
    }
    return subtables
  }
  throw new Error('Font has no Unicode cmap')
}

function hasGlyph(table, code) {
  const format = table.readUInt16BE(0)
  if (format === 4 && code <= 0xffff) {
    const count = table.readUInt16BE(6) / 2
    const starts = 16 + 2 * count
    const deltas = starts + 2 * count
    const offsets = deltas + 2 * count
    for (let i = 0; i < count; i++) {
      if (code < table.readUInt16BE(starts + 2 * i) || code > table.readUInt16BE(14 + 2 * i)) {
        continue
      }
      const delta = table.readInt16BE(deltas + 2 * i)
      const offsetPosition = offsets + 2 * i
      const offset = table.readUInt16BE(offsetPosition)
      if (!offset) {
        return ((code + delta) & 0xffff) !== 0
      }
      const glyph = table.readUInt16BE(
        offsetPosition + offset + 2 * (code - table.readUInt16BE(starts + 2 * i)),
      )
      return glyph !== 0 && ((glyph + delta) & 0xffff) !== 0
    }
  } else if (format === 12) {
    for (let i = 0; i < table.readUInt32BE(12); i++) {
      const pos = 16 + 12 * i
      const first = table.readUInt32BE(pos)
      const last = table.readUInt32BE(pos + 4)
      if (first <= code && code <= last) {
        return table.readUInt32BE(pos + 8) + code - first !== 0
      }
    }
  }
  return false
}

test('bundled math font covers the physics bank and does not depend on system fonts', () => {
  const directory = new URL('../src/entities/subject/data/physics/', import.meta.url)
  const data = readdirSync(directory)
    .filter((name) => /^topic-\d+\.json$/.test(name))
    .map((name) => readFileSync(new URL(name, directory), 'utf8'))
    .join('')
  const cmap = unicodeCmaps(font)
  // Check every printable code point, including vector combining marks.
  for (const symbol of new Set(data)) {
    const code = symbol.codePointAt(0)
    if (code < 32) {
      continue
    }
    assert.ok(
      cmap.some((table) => hasGlyph(table, code)),
      `Missing ${symbol} (U+${code.toString(16).toUpperCase()})`,
    )
  }

  assert.match(stylesheet, /font-family:\s*'Study Math'/)
  assert.match(stylesheet, /url\('\.\.\/shared\/assets\/fonts\/DejaVuSans\.ttf'\)/)
  assert.match(
    stylesheet,
    /:global\(body\)\s*\{[^}]*font:[^}]*'Segoe UI',\s*system-ui,\s*sans-serif/,
  )
  assert.doesNotMatch(stylesheet, /:global\(body\)\s*\{[^}]*'Study Math'/)
  const contentStyles = readFileSync(
    new URL('../src/entities/lecture/ui/RichContent.module.scss', import.meta.url),
    'utf8',
  )
  assert.match(contentStyles, /\.mathText\s*\{\s*font-family:\s*'Study Math', 'Segoe UI'/)
  const ranges = [
    ...stylesheet.match(/unicode-range:\s*([^;]+);/)[1].matchAll(/U\+([\da-f]+)(?:-([\da-f]+))?/gi),
  ].map(([, first, last]) => [parseInt(first, 16), parseInt(last ?? first, 16)])
  for (const digit of '0123456789') {
    const code = digit.codePointAt(0)
    assert.ok(
      !ranges.some(([from, to]) => code >= from && code <= to),
      `Math font must not override ordinary digit ${digit}`,
    )
  }
  const mathSymbols = [...'FagvLMBωφεαηρδ∑ᵢᵥ⃗₁₂₀ₓₐₖₘₙₚ₋²³⁰⁴⁵⁶⁷⁸⁹⁻′°×−√∫∮∼∝∞∥≈≠≥⊗⊙⊥⟨⟩']
  for (const symbol of mathSymbols) {
    const code = symbol.codePointAt(0)
    assert.ok(
      ranges.some(([from, to]) => code >= from && code <= to),
      `CSS range omits ${symbol}`,
    )
    assert.ok(
      cmap.some((table) => hasGlyph(table, code)),
      `Math font omits ${symbol}`,
    )
  }
  assert.match(
    readFileSync(new URL('../public/licenses/DejaVuSans.txt', import.meta.url), 'utf8'),
    /Bitstream Vera Fonts Copyright/,
  )
})
