import { useI18n } from '#shared/i18n'
import type { Locale } from '#shared/i18n'
import { autoAdvanceDelays, useSettings } from '#shared/settings'
import type { AutoAdvanceDelay, AutoAdvanceMode, ThemePreference } from '#shared/settings'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './SettingsPage.module.scss'

export function SettingsPage() {
  const { t, locale, setLocale } = useI18n()
  const { settings, updateSettings } = useSettings()

  return (
    <div className={pageStyles.narrow}>
      <div className={pageStyles.intro}>
        <h1>{t('appSettings')}</h1>
        <p>{t('appSettingsDescription')}</p>
      </div>
      <section className={styles.section} aria-labelledby="interface-settings">
        <h2 id="interface-settings">
          <Icon name="globe" />
          {t('interfaceSettings')}
        </h2>
        <div className={styles.row}>
          <div>
            <label htmlFor="language">{t('language')}</label>
            <p id="language-description">{t('languageDescription')}</p>
          </div>
          <select
            id="language"
            value={locale}
            aria-describedby="language-description"
            onChange={(event) => setLocale(event.target.value as Locale)}
          >
            <option value="ru" lang="ru">
              Русский
            </option>
            <option value="en" lang="en">
              English
            </option>
          </select>
        </div>
        <div className={styles.row}>
          <div>
            <label htmlFor="theme">{t('theme')}</label>
            <p id="theme-description">{t('themeDescription')}</p>
          </div>
          <select
            id="theme"
            value={settings.theme}
            aria-describedby="theme-description"
            onChange={(event) => updateSettings({ theme: event.target.value as ThemePreference })}
          >
            <option value="system">{t('themeSystem')}</option>
            <option value="light">{t('themeLight')}</option>
            <option value="dark">{t('themeDark')}</option>
          </select>
        </div>
      </section>
      <section className={styles.section} aria-labelledby="practice-settings">
        <h2 id="practice-settings">
          <Icon name="play" />
          {t('practiceSettings')}
        </h2>
        <div className={styles.row}>
          <div>
            <label htmlFor="auto-advance">{t('autoAdvance')}</label>
            <p id="auto-advance-description">{t('autoAdvanceDescription')}</p>
          </div>
          <select
            id="auto-advance"
            value={settings.autoAdvanceMode}
            aria-describedby="auto-advance-description"
            onChange={(event) =>
              updateSettings({ autoAdvanceMode: event.target.value as AutoAdvanceMode })
            }
          >
            <option value="manual">{t('autoAdvanceManual')}</option>
            <option value="correct">{t('autoAdvanceCorrect')}</option>
            <option value="all">{t('autoAdvanceAll')}</option>
          </select>
        </div>
        <div className={styles.row}>
          <div>
            <label htmlFor="auto-advance-delay">{t('autoAdvanceDelay')}</label>
            <p id="auto-advance-delay-description">{t('autoAdvanceDelayDescription')}</p>
          </div>
          <select
            id="auto-advance-delay"
            value={settings.autoAdvanceDelay}
            disabled={settings.autoAdvanceMode === 'manual'}
            aria-describedby="auto-advance-delay-description"
            onChange={(event) =>
              updateSettings({ autoAdvanceDelay: Number(event.target.value) as AutoAdvanceDelay })
            }
          >
            {autoAdvanceDelays.map((seconds) => (
              <option key={seconds} value={seconds}>
                {t('secondsOption', { count: seconds })}
              </option>
            ))}
          </select>
        </div>
      </section>
    </div>
  )
}
