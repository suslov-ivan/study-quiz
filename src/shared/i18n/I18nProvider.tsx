import { I18nContext } from './useI18n.ts'
import type { I18n } from './useI18n.ts'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { messages } from './messages.ts'
import type { Locale } from './messages.ts'

const languageKey = 'study-quiz:locale'
const questionForms: Record<Locale, Partial<Record<Intl.LDMLPluralRule, string>>> = {
  ru: { one: 'вопрос', few: 'вопроса', many: 'вопросов', other: 'вопроса' },
  en: { one: 'question', other: 'questions' },
}

function readLocale(): Locale {
  try {
    return localStorage.getItem(languageKey) === 'en' ? 'en' : 'ru'
  } catch {
    return 'ru'
  }
}

export function I18nProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [locale, setLocale] = useState<Locale>(readLocale)

  useEffect(() => {
    document.documentElement.lang = locale
    try {
      localStorage.setItem(languageKey, locale)
    } catch {
      // The current session can still change languages.
    }
  }, [locale])

  const value = useMemo<I18n>(() => {
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
      .format
    const plural = new Intl.PluralRules(locale)
    return {
      locale,
      setLocale,
      number,
      percent,
      t: (key, values) =>
        messages[locale][key].replace(/\{(\w+)\}/g, (token, name: string) => {
          const value = values?.[name]
          return typeof value === 'number' ? number(value) : (value ?? token)
        }),
      questionCount: (count) => {
        const forms = questionForms[locale]
        return number(count) + ' ' + (forms[plural.select(count)] ?? forms.other)
      },
    }
  }, [locale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
