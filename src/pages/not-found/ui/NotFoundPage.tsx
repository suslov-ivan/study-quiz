import { useI18n } from '#shared/i18n'
import { Link } from 'react-router-dom'
import { homePath } from '#shared/routes'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <>
      <h1>{t('notFound')}</h1>
      <Link to={homePath}>{t('backToSubjects')}</Link>
    </>
  )
}
