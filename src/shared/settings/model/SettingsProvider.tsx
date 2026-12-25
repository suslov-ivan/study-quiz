import { SettingsContext } from './useSettings.ts'
import type { SettingsContextValue } from './useSettings.ts'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { normalizeSettings, readSettings, saveSettings } from './settings.ts'

export function SettingsProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [settings, setSettings] = useState(readSettings)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      updateSettings: (patch) =>
        setSettings((current) => normalizeSettings({ ...current, ...patch })),
    }),
    [settings],
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
