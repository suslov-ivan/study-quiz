import { createContext, useContext } from 'react'
import type { StudySettings } from './settings.ts'

export type SettingsContextValue = {
  settings: StudySettings
  updateSettings: (patch: Partial<StudySettings>) => void
}

export const SettingsContext = createContext<SettingsContextValue | null>(null)

export function useSettings() {
  const value = useContext(SettingsContext)
  if (!value) {
    throw new Error('SettingsProvider is missing')
  }
  return value
}
