import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { normalizeSettings, readSettings, saveSettings } from './settings.ts'
import type { StudySettings } from './settings.ts'

type SettingsContextValue = {
  settings: StudySettings
  updateSettings: (patch: Partial<StudySettings>) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(readSettings)
  useEffect(() => { saveSettings(settings) }, [settings])

  const value = useMemo<SettingsContextValue>(() => ({
    settings,
    updateSettings: patch => setSettings(current => normalizeSettings({ ...current, ...patch })),
  }), [settings])

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('SettingsProvider is missing')
  return value
}
