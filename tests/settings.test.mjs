import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  autoAdvanceDelay,
  scheduleAutoAdvance,
} from '../src/features/take-quiz/model/autoAdvance.ts'
import {
  defaultSettings,
  normalizeSettings,
  readSettings,
  saveSettings,
  settingsKey,
} from '../src/shared/settings/model/settings.ts'
import { settingsPath } from '#shared/routes'

test('settings are opt-in and unsupported values fall back to defaults', () => {
  assert.deepEqual(normalizeSettings(null), defaultSettings)
  assert.deepEqual(normalizeSettings({ autoAdvanceMode: 'all', autoAdvanceDelay: 15 }), {
    theme: 'system',
    autoAdvanceMode: 'all',
    autoAdvanceDelay: 15,
  })
  assert.deepEqual(
    normalizeSettings({ autoAdvanceMode: 'invalid', autoAdvanceDelay: -1 }),
    defaultSettings,
  )
  assert.deepEqual(normalizeSettings({ autoAdvanceMode: 'correct', autoAdvanceDelay: '5' }), {
    theme: 'system',
    autoAdvanceMode: 'correct',
    autoAdvanceDelay: 5,
  })
  assert.equal(settingsPath, '/settings/')
})

test('theme defaults to system and accepts only supported preferences', () => {
  assert.equal(defaultSettings.theme, 'system')
  for (const theme of ['system', 'light', 'dark']) {
    assert.equal(normalizeSettings({ theme }).theme, theme)
  }
  for (const theme of [null, undefined, false, 'auto', 'LIGHT', 1]) {
    assert.equal(normalizeSettings({ theme }).theme, 'system')
  }
})

test('settings persist locally and malformed or blocked storage uses defaults', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const storage = new Map()
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
      },
    })
    assert.deepEqual(readSettings(), defaultSettings)
    storage.set(settingsKey, JSON.stringify({ autoAdvanceMode: 'all', autoAdvanceDelay: 3 }))
    assert.deepEqual(readSettings(), {
      theme: 'system',
      autoAdvanceMode: 'all',
      autoAdvanceDelay: 3,
    })
    const preferences = { theme: 'light', autoAdvanceMode: 'correct', autoAdvanceDelay: 10 }
    saveSettings(preferences)
    assert.deepEqual(readSettings(), preferences)
    saveSettings({ ...preferences, theme: 'dark' })
    assert.equal(readSettings().theme, 'dark')
    saveSettings({ ...preferences, theme: 'system' })
    assert.equal(readSettings().theme, 'system')
    storage.set(settingsKey, '{broken')
    assert.deepEqual(readSettings(), defaultSettings)
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage denied')
      },
    })
    assert.deepEqual(readSettings(), defaultSettings)
    assert.doesNotThrow(() => saveSettings(preferences))
  } finally {
    if (original) {
      Object.defineProperty(globalThis, 'localStorage', original)
    } else {
      delete globalThis.localStorage
    }
  }
})

const question = {
  id: 'q1',
  type: 'single',
  prompt: 'Question',
  options: [
    { id: 'a', label: 'Correct' },
    { id: 'b', label: 'Incorrect' },
  ],
  correct: 'a',
  explanation: 'Explanation',
}
const run = { mode: 'study', questions: [question], index: 0, answers: [] }
const correctOnly = { autoAdvanceMode: 'correct', autoAdvanceDelay: 3 }
const all = { autoAdvanceMode: 'all', autoAdvanceDelay: 10 }

test('automatic transition respects review status, correctness, mode, and skips', () => {
  assert.equal(autoAdvanceDelay({ ...run, review: 'a' }, defaultSettings), undefined)
  assert.equal(autoAdvanceDelay(run, all), undefined)
  assert.equal(autoAdvanceDelay({ ...run, review: null }, all), undefined)
  assert.equal(autoAdvanceDelay({ ...run, mode: 'exam', review: 'a' }, all), undefined)
  assert.equal(autoAdvanceDelay({ ...run, review: 'a' }, correctOnly), 3000)
  assert.equal(autoAdvanceDelay({ ...run, review: 'b' }, correctOnly), undefined)
  assert.equal(autoAdvanceDelay({ ...run, review: 'a' }, all), 10000)
  assert.equal(autoAdvanceDelay({ ...run, review: 'b' }, all), 10000)
})

function fakeClock() {
  let now = 0
  let id = 0
  const entries = new Map()
  return {
    now: () => now,
    setTimeout(callback, delay) {
      entries.set(++id, { callback, deadline: now + delay })
      return id
    },
    clearTimeout(timer) {
      entries.delete(timer)
    },
    advance(ms) {
      const target = now + ms
      for (;;) {
        const due = [...entries]
          .filter(([, item]) => item.deadline <= target)
          .sort((a, b) => a[1].deadline - b[1].deadline)[0]
        if (!due) {
          break
        }
        const [key, item] = due
        entries.delete(key)
        now = item.deadline
        item.callback()
      }
      now = target
    },
  }
}

test('countdown advances exactly once at the configured delay', () => {
  const clock = fakeClock()
  const ticks = []
  let advances = 0
  scheduleAutoAdvance(
    3000,
    (value) => ticks.push(value),
    () => advances++,
    clock,
  )
  clock.advance(2999)
  assert.deepEqual(ticks, [3, 2, 1])
  assert.equal(advances, 0)
  clock.advance(1)
  assert.equal(advances, 1)
  clock.advance(60000)
  assert.equal(advances, 1)
})

test('cancellation prevents transitions and countdown updates', () => {
  const clock = fakeClock()
  const ticks = []
  let advances = 0
  const cancel = scheduleAutoAdvance(
    5000,
    (value) => ticks.push(value),
    () => advances++,
    clock,
  )
  clock.advance(1000)
  cancel()
  cancel()
  clock.advance(60000)
  assert.deepEqual(ticks, [5, 4])
  assert.equal(advances, 0)
})
