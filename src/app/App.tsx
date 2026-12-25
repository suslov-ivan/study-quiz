import { useI18n } from '#shared/i18n'
import type { ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useMatch, useParams } from 'react-router-dom'
import type { Subject } from '#entities/subject'
import { findSubject } from '#entities/subject/catalog'
import { CatalogPage } from '#pages/catalog'
import { SubjectsPage } from '#pages/subjects'
import { ExamPage } from '#pages/exam'
import { LecturePage } from '#pages/lecture'
import { NotFoundPage } from '#pages/not-found'
import { SectionPage } from '#pages/section'
import { TrainingPage } from '#pages/training'
import { SettingsPage } from '#pages/settings'
import { Icon } from '#shared/ui/Icon.tsx'
import { StatisticsPage } from '#pages/statistics'
import {
  examRoute,
  homePath,
  settingsPath,
  subjectPath,
  lectureRoute,
  sectionRoute,
  statisticsPath,
  statisticsRoute,
  subjectRoute,
  trainingRoute,
} from '#shared/routes'
import styles from './App.module.scss'

function Header() {
  const { t } = useI18n()
  const subject = findSubject(useMatch('/subjects/:subjectId/*')?.params.subjectId)
  return (
    <header className={styles.header}>
      <div className={styles.shell + ' ' + styles.headerRow}>
        <Link className={styles.brand} to={homePath}>
          <img
            className={styles.brandMark}
            src={import.meta.env.BASE_URL + 'study-quiz.svg'}
            width="36"
            height="36"
            alt=""
          />
          <span>study-quiz</span>
        </Link>
        <nav className={styles.nav} aria-label={t('navigation')}>
          <NavLink className={styles.navLink} to={homePath} end>
            {t('subjects')}
          </NavLink>
          {subject && (
            <>
              <NavLink className={styles.navLink} to={subjectPath(subject.id)} end>
                {t('lectures')}
              </NavLink>
              <NavLink className={styles.navLink} to={statisticsPath(subject.id)}>
                {t('statistics')}
              </NavLink>
            </>
          )}
        </nav>
        <NavLink
          className={styles.settingsLink}
          to={settingsPath}
          title={t('appSettings')}
          aria-label={t('appSettings')}
        >
          <Icon name="settings" />
          <span>{t('appSettings')}</span>
        </NavLink>
      </div>
    </header>
  )
}

function SubjectRoute({ render }: { render: (subject: Subject) => ReactNode }) {
  const subject = findSubject(useParams().subjectId)
  return subject ? <div key={subject.id}>{render(subject)}</div> : <NotFoundPage />
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Header />
      <main className={styles.shell}>
        <Routes>
          <Route path={homePath} element={<SubjectsPage />} />
          <Route path={settingsPath} element={<SettingsPage />} />
          <Route
            path={subjectRoute}
            element={<SubjectRoute render={(subject) => <CatalogPage subject={subject} />} />}
          />
          <Route
            path={statisticsRoute}
            element={<SubjectRoute render={(subject) => <StatisticsPage subject={subject} />} />}
          />
          <Route
            path={trainingRoute}
            element={<SubjectRoute render={(subject) => <TrainingPage subject={subject} />} />}
          />
          <Route
            path={examRoute}
            element={<SubjectRoute render={(subject) => <ExamPage subject={subject} />} />}
          />
          <Route
            path={sectionRoute}
            element={
              <SubjectRoute
                render={(subject) => <SectionPage subject={subject} notFound={<NotFoundPage />} />}
              />
            }
          />
          <Route
            path={lectureRoute}
            element={
              <SubjectRoute
                render={(subject) => <LecturePage subject={subject} notFound={<NotFoundPage />} />}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
