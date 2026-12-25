import { createRoot } from 'react-dom/client'
import { I18nProvider } from '#shared/i18n'
import { SettingsProvider } from '#shared/settings'
import { App } from './App.tsx'
import './theme.scss'

const root = document.getElementById('root')
if (!root) {
  throw new Error('Root element is missing')
}

createRoot(root).render(
  <I18nProvider>
    <SettingsProvider>
      <App />
    </SettingsProvider>
  </I18nProvider>,
)
