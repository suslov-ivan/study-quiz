import { createRoot } from 'react-dom/client'
import { I18nProvider } from '#shared/i18n'
import { App } from './App.tsx'

createRoot(document.getElementById('root')!).render(<I18nProvider><App /></I18nProvider>)
