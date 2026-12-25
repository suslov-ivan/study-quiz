export const themePreferences = ['system', 'light', 'dark'] as const
export const autoAdvanceModes = ['manual', 'correct', 'all'] as const
export const autoAdvanceDelays = [1, 2, 3, 5, 10, 15, 30] as const

export type ThemePreference = (typeof themePreferences)[number]
export type AutoAdvanceMode = (typeof autoAdvanceModes)[number]
export type AutoAdvanceDelay = (typeof autoAdvanceDelays)[number]
export type StudySettings = {
  theme: ThemePreference
  autoAdvanceMode: AutoAdvanceMode
  autoAdvanceDelay: AutoAdvanceDelay
}

export const settingsKey = 'study-quiz:settings:v1'
export const defaultSettings: StudySettings = {
  theme: 'system',
  autoAdvanceMode: 'manual',
  autoAdvanceDelay: 5,
}

export function normalizeSettings(value: unknown): StudySettings {
  const source = value && typeof value === 'object' ? (value as Partial<StudySettings>) : {}
  return {
    theme: themePreferences.find((theme) => theme === source.theme) ?? defaultSettings.theme,
    autoAdvanceMode:
      autoAdvanceModes.find((mode) => mode === source.autoAdvanceMode) ??
      defaultSettings.autoAdvanceMode,
    autoAdvanceDelay:
      autoAdvanceDelays.find((delay) => delay === source.autoAdvanceDelay) ??
      defaultSettings.autoAdvanceDelay,
  }
}

export function readSettings(): StudySettings {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem(settingsKey) ?? 'null'))
  } catch {
    return { ...defaultSettings }
  }
}

export function saveSettings(settings: StudySettings) {
  try {
    localStorage.setItem(settingsKey, JSON.stringify(settings))
  } catch {
    // Settings are still available for the current session.
  }
}
