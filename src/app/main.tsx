import { createRoot } from 'react-dom/client'
import { I18nProvider } from '#shared/i18n'
import { SettingsProvider } from '#shared/settings'
import { App } from './App.tsx'

createRoot(document.getElementById('root')!).render(<I18nProvider><SettingsProvider><App /></SettingsProvider></I18nProvider>)
