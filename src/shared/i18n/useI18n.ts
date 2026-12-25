import { createContext, useContext } from 'react'
import type { Locale, MessageKey } from './messages.ts'

export type I18n = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: MessageKey, values?: Record<string, string | number>) => string
  number: (value: number) => string
  percent: (ratio: number) => string
  questionCount: (value: number) => string
}

export const I18nContext = createContext<I18n | null>(null)

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) {
    throw new Error('I18nProvider is missing')
  }
  return value
}
