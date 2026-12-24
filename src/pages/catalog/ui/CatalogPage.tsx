import { useState } from 'react'
import { useI18n } from '#shared/i18n'
import { Link } from 'react-router-dom'
import { readHistory } from '#entities/attempt'
import { topicHistoryKey } from '#entities/subject'
import type { Subject } from '#entities/subject'
import { examPath, homePath, lecturePath, sectionPath, trainingPath } from '#shared/routes'
import { Icon } from '#shared/ui/Icon.tsx'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './CatalogPage.module.scss'

const filters = ['allTopics', 'notAttempted', 'attempted'] as const
type Filter = typeof filters[number]
const normalize = (text: string) => text.toLocaleLowerCase().replaceAll('ё', 'е').trim()

export function CatalogPage({ subject }: { subject: Subject }) {
  const { locale, t, number, questionCount, percent } = useI18n()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('allTopics')
  if (!subject.lectures.length) return <>
    <Link className={pageStyles.back} to={homePath}>{t('backToSubjects')}</Link>
    <div className={pageStyles.intro}>
      <h1>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</h1>
    </div>
    <section className={styles.emptySubject}>
      <Icon name={subject.icon ?? 'book'} width="32" height="32" />
      <h2>{t('noTopicsYet')}</h2>
      <p>{t('subjectEmptyDescription')}</p>
    </section>
  </>
  const histories = new Map(subject.lectures.map(lecture => [lecture.id, readHistory(topicHistoryKey(subject.id, lecture.id))]))
  const attempted = subject.lectures.filter(lecture => histories.get(lecture.id)?.length).length
  const total = subject.lectures.reduce((sum, lecture) => sum + lecture.questions.length, 0)
  const query = normalize(search)
  const groups = subject.groups.map(group => ({
    ...group,
    hasQuestions: group.lectures.some(lecture => lecture.questions.length > 0),
    lectures: group.lectures.filter(lecture => {
      const hasAttempt = Boolean(histories.get(lecture.id)?.length)
      if (filter === 'notAttempted' && hasAttempt || filter === 'attempted' && !hasAttempt) return false
      return normalize([lecture.title, lecture.topic, lecture.english?.title, lecture.english?.topic, group.title, group.englishTitle].filter(Boolean).join(' ')).includes(query)
    }),
  })).filter(group => group.lectures.length)
  const shown = groups.reduce((sum, group) => sum + group.lectures.length, 0)
  return <>
    <Link className={pageStyles.back} to={homePath}>{t('backToSubjects')}</Link>
    <div className={styles.heading}>
      <div className={pageStyles.intro}>
        <h1>{locale === 'en' && subject.englishTitle ? subject.englishTitle : subject.title}</h1>
        <p>{t('topicsCount', { count: number(subject.lectures.length) })} · {questionCount(total)}</p>
      </div>
      <div className={styles.summary}>
        <span>{t('topicsAttempted')}</span>
        <strong>{number(attempted)} / {number(subject.lectures.length)}</strong>
        <progress value={attempted} max={subject.lectures.length || 1} aria-label={t('topicsAttempted')} />
      </div>
    </div>
    {(total > 0 || subject.exam) && <div className={styles.quickActions}>
      {total > 0 && <Link className={styles.trainingCard} to={trainingPath(subject.id)}>
        <span className={styles.actionIcon}><Icon name="layers" width="24" height="24"/></span>
        <div><h2>{t('subjectTraining')}</h2><p>{t('subjectTrainingDescription')}</p></div>
        <Icon name="arrow" className={styles.actionArrow}/>
      </Link>}
      {subject.exam && <Link className={styles.examCard} to={examPath(subject.id)}>
        <span className={styles.actionIcon}><Icon name="target" width="24" height="24"/></span>
        <div><h2>{t('examTitle')}</h2><p>{questionCount(subject.exam.questions)} · {t('examPassShort', { pass: subject.exam.passScore })}</p></div>
        <Icon name="arrow" className={styles.actionArrow}/>
      </Link>}
    </div>}
    <div className={styles.listHeader}>
      <h2>{t('lectures')} <span>{number(shown)}</span></h2>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Icon name="search" width="18" height="18"/>
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t('searchTopics')} aria-label={t('searchTopics')}/>
          {search && <button type="button" aria-label={t('clearSearch')} onClick={() => setSearch('')}><Icon name="close" width="16" height="16"/></button>}
        </label>
        <select className={styles.filter} value={filter} onChange={event => setFilter(event.target.value as Filter)} aria-label={t('filterTopics')}>
          {filters.map(item => <option key={item} value={item}>{t(item)}</option>)}
        </select>
      </div>
    </div>
    {locale === 'en' && <p className={styles.notice}>{t('contentLanguage')}</p>}
    {groups.length ? groups.map(({ id, title, englishTitle, hasQuestions, lectures: topics }) => <section key={id ?? title} className={styles.section}>
      {title && <div className={styles.sectionHeader}>
        <h3>{locale === 'en' && englishTitle ? englishTitle : title}</h3>
        {id && hasQuestions && <Link className={styles.sectionLink} to={sectionPath(subject.id, id)} aria-label={t('sectionQuizFor', { title })}>{t('sectionQuiz')} <Icon name="arrow" width="16" height="16"/></Link>}
      </div>}
      <ul className={styles.catalog}>
        {topics.map(lecture => {
          const [last] = histories.get(lecture.id) ?? []
          const labels = locale === 'en' && lecture.english ? lecture.english : lecture
          return <li key={lecture.id}>
            <Link className={styles.lectureCard} to={lecturePath(subject.id, lecture.id)}>
              <span className={last ? styles.done : styles.todo}><Icon name={last ? 'check' : 'book'} width="19" height="19"/></span>
              <div className={styles.lectureTitle}>
                {lecture.demo && <span className={pageStyles.badge}>{t('demo')}</span>}
                <h4 lang={labels === lecture ? 'ru' : 'en'}>{labels.title}</h4>
                {!id && labels.topic && <p lang={labels === lecture ? 'ru' : 'en'}>{labels.topic}</p>}
              </div>
              <span className={styles.questionCount}>{questionCount(lecture.questions.length)}</span>
              <span className={styles.result} data-attempted={Boolean(last)}>{last ? <><strong>{percent(last.score / last.total)}</strong><small>{t('latestResult')}</small></> : t('notAttempted')}</span>
              <Icon name="chevron" className={styles.lectureArrow} width="18" height="18"/>
            </Link>
          </li>
        })}
      </ul>
    </section>) : <div className={styles.empty}>
      <Icon name="search" width="28" height="28"/>
      <h3>{t('noMatchingTopics')}</h3>
      <button className={pageStyles.secondary} onClick={() => { setSearch(''); setFilter('allTopics') }}>{t('resetFilters')}</button>
    </div>}
  </>
}
