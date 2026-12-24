import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { messages } from './messages.ts'
import type { Locale, MessageKey } from './messages.ts'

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

type I18n = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: MessageKey, values?: Record<string, string | number>) => string
  number: (value: number) => string
  percent: (ratio: number) => string
  questionCount: (value: number) => string
}

const I18nContext = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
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
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format
    const plural = new Intl.PluralRules(locale)
    return {
      locale, setLocale, number, percent,
      t: (key, values) => messages[locale][key].replace(/\{(\w+)\}/g, (token, name: string) => {
        const value = values?.[name]
        return typeof value === 'number' ? number(value) : value ?? token
      }),
      questionCount: count => {
        const forms = questionForms[locale]
        return number(count) + ' ' + (forms[plural.select(count)] ?? forms.other)
      },
    }
  }, [locale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('I18nProvider is missing')
  return value
}
