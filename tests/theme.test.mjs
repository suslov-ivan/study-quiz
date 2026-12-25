import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { compileString } from 'sass'

const source = readFileSync(new URL('../src/app/theme.scss', import.meta.url), 'utf8')
const { css } = compileString(source)
const darkRule = /:root\s*\{([^}]+)\}/
const lightRule = /:root\[data-theme=light\]\s*\{([^}]+)\}/
const systemRule =
  /@media \(prefers-color-scheme: light\)\s*\{\s*:root:not\(\[data-theme\]\),\s*:root\[data-theme=system\]\s*\{([^}]+)\}/

function palette(rule) {
  const block = css.match(rule)?.[1]
  assert.ok(block, 'Theme rule is missing')
  return Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+):\s*([^;]+);/g), ([, key, value]) => [key, value.trim()]),
  )
}

test('manual and system themes use the same complete light palette', () => {
  const dark = palette(darkRule)
  const light = palette(lightRule)
  assert.deepEqual(light, palette(systemRule))
  assert.deepEqual(
    Object.keys(light).sort(),
    Object.keys(dark)
      .filter((key) => key !== 'radius')
      .sort(),
  )
  assert.match(css.match(darkRule)[1], /color-scheme: dark;/)
  assert.match(css.match(lightRule)[1], /color-scheme: light;/)
  assert.match(css.match(systemRule)[1], /color-scheme: light;/)
  assert.equal(dark['math-filter'], 'invert(1)')
  assert.equal(light['math-filter'], 'none')
  const mathStyles = readFileSync(
    new URL('../src/shared/ui/MathText.module.scss', import.meta.url),
    'utf8',
  )
  assert.match(mathStyles, /filter: var\(--math-filter\);/)
})

function luminance(hex) {
  const color = hex.slice(1)
  const digits = color.length === 3 ? Array.from(color, (digit) => digit.repeat(2)).join('') : color
  const channels = digits.match(/../g).map((value) => {
    const channel = Number.parseInt(value, 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(foreground, background) {
  const levels = [luminance(foreground), luminance(background)]
  return (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05)
}

test('theme text, accents and answer feedback maintain readable contrast', () => {
  const pairs = [
    ['text', 'bg'],
    ['text', 'surface'],
    ['muted', 'surface'],
    ['subtle', 'surface-hover'],
    ['accent', 'surface'],
    ['accent', 'accent-surface'],
    ['accent-ink', 'accent'],
    ['accent-ink', 'accent-hover'],
    ['success-text', 'success-surface'],
    ['error-text', 'error-surface'],
    ['warning-text', 'warning-surface'],
  ]
  for (const colors of [palette(darkRule), palette(lightRule)]) {
    for (const [foreground, background] of pairs) {
      assert.ok(
        contrast(colors[foreground], colors[background]) >= 4.5,
        `Insufficient contrast for ${foreground} on ${background}`,
      )
    }
  }
})
