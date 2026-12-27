import { useI18n } from '#shared/i18n'
import type { Question } from '#entities/lecture'
import type { TrainingSource } from '#entities/subject'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './TakeQuiz.module.scss'

const questionTypes: Question['type'][] = [
  'single',
  'multiple',
  'text',
  'matching',
  'dropdown',
  'strike',
  'placement',
]

type Props = {
  sources: TrainingSource[]
  sourceId: string
  sourceCount: number
  changeSource: (id: string) => void
  practiceCount: number
  includePractice: boolean
  changeIncludePractice: (value: boolean) => void
  availableTypes: Question['type'][]
  selectedTypes: Question['type'][]
  toggleType: (type: Question['type']) => void
  availableCount: number
  limit: number
  setLimit: (limit: number) => void
  shuffleQuestions: boolean
  setShuffleQuestions: (value: boolean) => void
  shuffleOptions: boolean
  setShuffleOptions: (value: boolean) => void
  start: () => void
}

export function QuizSetup(props: Readonly<Props>) {
  const { locale, t, number, questionCount } = useI18n()
  const {
    sources,
    sourceId,
    sourceCount,
    changeSource,
    practiceCount,
    includePractice,
    changeIncludePractice,
    availableTypes,
    selectedTypes,
    toggleType,
    availableCount,
    limit,
    setLimit,
    shuffleQuestions,
    setShuffleQuestions,
    shuffleOptions,
    setShuffleOptions,
    start,
  } = props
  const presets = [5, 10, 20, 50].filter((value) => value < availableCount)
  const count = limit || availableCount
  return (
    <section className={styles.panel}>
      <div className={styles.setupHeading}>
        <h2>{t('quizSettings')}</h2>
        <p>{t('practiceFeedback')}</p>
      </div>
      {sources.length > 0 && (
        <div className={styles.setting}>
          <fieldset className={styles.settingField}>
            <legend>{t('questionSource')}</legend>
            <div className={styles.typeOptions}>
              {[
                { id: 'all', title: t('allQuestionSources'), count: sourceCount },
                ...sources.map((source) => ({
                  id: source.id,
                  title:
                    locale === 'en' && source.englishTitle ? source.englishTitle : source.title,
                  count: source.questions.length,
                })),
              ].map((source) => (
                <label key={source.id} className={styles.typeToggle}>
                  <input
                    type="radio"
                    name="quiz-question-source"
                    checked={sourceId === source.id}
                    onChange={() => changeSource(source.id)}
                  />
                  <span>
                    {source.title} ({number(source.count)})
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}
      {practiceCount > 0 && (
        <div className={styles.setting}>
          <label className={styles.switchRow}>
            <span>{t('includePracticeQuestions')}</span>
            <input
              type="checkbox"
              role="switch"
              checked={includePractice}
              onChange={(event) => changeIncludePractice(event.target.checked)}
            />
          </label>
          <p className={styles.hint}>{t('includePracticeHint', { count: practiceCount })}</p>
        </div>
      )}
      <div className={styles.setting}>
        <fieldset className={styles.settingField}>
          <legend>{t('questionTypes')}</legend>
          <div className={styles.typeOptions}>
            {questionTypes
              .filter((type) => availableTypes.includes(type))
              .map((type) => (
                <label key={type} className={styles.typeToggle}>
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() => toggleType(type)}
                  />
                  <span>{t(type)}</span>
                </label>
              ))}
          </div>
          {!availableCount && (
            <p className={styles.hint}>
              <output>
                {t(availableTypes.length ? 'selectTypesHint' : 'noFilteredQuestions')}
              </output>
            </p>
          )}
        </fieldset>
      </div>
      <div className={styles.setting}>
        <fieldset className={styles.settingField}>
          <legend>{t('questionLimit')}</legend>
          <div className={styles.presets}>
            {presets.map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={limit === value}
                onClick={() => setLimit(value)}
              >
                {number(value)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={limit === 0}
              disabled={!availableCount}
              onClick={() => setLimit(0)}
            >
              {t('allQuestions', { count: availableCount })}
            </button>
          </div>
          <label className={styles.count}>
            {t('customCount')}
            <input
              type="number"
              min={1}
              max={availableCount || 1}
              step={1}
              inputMode="numeric"
              value={limit || ''}
              placeholder={number(availableCount)}
              disabled={!availableCount}
              onChange={(event) => {
                const value = event.target.valueAsNumber
                setLimit(
                  Number.isFinite(value)
                    ? Math.min(availableCount, Math.max(1, Math.floor(value)))
                    : 0,
                )
              }}
            />
          </label>
        </fieldset>
      </div>
      <div className={styles.switches}>
        <label className={styles.switchRow}>
          <span>{t('shuffleQuestions')}</span>
          <input
            type="checkbox"
            role="switch"
            checked={shuffleQuestions}
            onChange={(event) => setShuffleQuestions(event.target.checked)}
          />
        </label>
        <label className={styles.switchRow}>
          <span>{t('shuffleOptions')}</span>
          <input
            type="checkbox"
            role="switch"
            checked={shuffleOptions}
            onChange={(event) => setShuffleOptions(event.target.checked)}
          />
        </label>
      </div>
      <div className={styles.setupFooter}>
        <div>
          <span>{t('selectedQuestions')}</span>
          <strong>{questionCount(count)}</strong>
        </div>
        <button className={pageStyles.primary} disabled={!availableCount} onClick={start}>
          {t('startQuiz')} <Icon name="arrow" width="18" height="18" />
        </button>
      </div>
    </section>
  )
}
