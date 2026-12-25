import { useState } from 'react'
import { useI18n } from '#shared/i18n'
import { Link } from 'react-router-dom'
import { readHistory } from '#entities/attempt'
import { topicHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { examPath, homePath, trainingPath } from '#shared/routes'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './CatalogPage.module.scss'

import { filterCatalogGroups, topicFilters } from '../model/catalog.ts'
import type { TopicFilter } from '../model/catalog.ts'
import { CatalogSection } from './CatalogSection.tsx'

export function CatalogPage({ subject }: Readonly<{ subject: Subject }>) {
  const { locale, t, number, questionCount } = useI18n()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<TopicFilter>('allTopics')
  if (!subject.lectures.length) {
    return (
      <>
        <Link className={pageStyles.back} to={homePath}>
          {t('backToSubjects')}
        </Link>
        <div className={pageStyles.intro}>
          <h1>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</h1>
        </div>
        <section className={styles.emptySubject}>
          <Icon name={subject.icon ?? 'book'} width="32" height="32" />
          <h2>{t('noTopicsYet')}</h2>
          <p>{t('subjectEmptyDescription')}</p>
        </section>
      </>
    )
  }
  const histories = new Map(
    subject.lectures.map((lecture) => [
      lecture.id,
      readHistory(topicHistoryKey(subject.id, lecture.id)),
    ]),
  )
  const attempted = subject.lectures.filter((lecture) => histories.get(lecture.id)?.length).length
  const total = subject.lectures.reduce((sum, lecture) => sum + lecture.questions.length, 0)
  const groups = filterCatalogGroups(subject.groups, histories, search, filter)
  const shown = groups.reduce((sum, group) => sum + group.lectures.length, 0)
  return (
    <>
      <Link className={pageStyles.back} to={homePath}>
        {t('backToSubjects')}
      </Link>
      <div className={styles.heading}>
        <div className={pageStyles.intro}>
          <h1>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</h1>
          <p>
            {t('topicsCount', { count: number(subject.lectures.length) })} · {questionCount(total)}
          </p>
        </div>
        <div className={styles.summary}>
          <span>{t('topicsAttempted')}</span>
          <strong>
            {number(attempted)} / {number(subject.lectures.length)}
          </strong>
          <progress
            value={attempted}
            max={subject.lectures.length || 1}
            aria-label={t('topicsAttempted')}
          />
        </div>
      </div>
      {(total > 0 || subject.exam) && (
        <div className={styles.quickActions}>
          {total > 0 && (
            <Link className={styles.trainingCard} to={trainingPath(subject.id)}>
              <span className={styles.actionIcon}>
                <Icon name="layers" width="24" height="24" />
              </span>
              <div>
                <h2>{t('subjectTraining')}</h2>
                <p>{t('subjectTrainingDescription')}</p>
              </div>
              <Icon name="arrow" className={styles.actionArrow} />
            </Link>
          )}
          {subject.exam && (
            <Link className={styles.examCard} to={examPath(subject.id)}>
              <span className={styles.actionIcon}>
                <Icon name="target" width="24" height="24" />
              </span>
              <div>
                <h2>{t('examTitle')}</h2>
                <p>
                  {questionCount(subject.exam.questions)} ·{' '}
                  {t('examPassShort', { pass: subject.exam.passScore })}
                </p>
              </div>
              <Icon name="arrow" className={styles.actionArrow} />
            </Link>
          )}
        </div>
      )}
      <div className={styles.listHeader}>
        <h2>
          {t('lectures')} <span>{number(shown)}</span>
        </h2>
        <div className={styles.toolbar}>
          <label className={styles.search}>
            <Icon name="search" width="18" height="18" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('searchTopics')}
              aria-label={t('searchTopics')}
            />
            {search && (
              <button type="button" aria-label={t('clearSearch')} onClick={() => setSearch('')}>
                <Icon name="close" width="16" height="16" />
              </button>
            )}
          </label>
          <select
            className={styles.filter}
            value={filter}
            onChange={(event) => setFilter(event.target.value as TopicFilter)}
            aria-label={t('filterTopics')}
          >
            {topicFilters.map((item) => (
              <option key={item} value={item}>
                {t(item)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {locale === 'en' && <p className={styles.notice}>{t('contentLanguage')}</p>}
      {groups.length ? (
        groups.map((group) => (
          <CatalogSection
            key={group.id ?? group.title}
            subjectId={subject.id}
            group={group}
            histories={histories}
          />
        ))
      ) : (
        <div className={styles.empty}>
          <Icon name="search" width="28" height="28" />
          <h3>{t('noMatchingTopics')}</h3>
          <button
            className={pageStyles.secondary}
            onClick={() => {
              setSearch('')
              setFilter('allTopics')
            }}
          >
            {t('resetFilters')}
          </button>
        </div>
      )}
    </>
  )
}
