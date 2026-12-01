import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Waves } from 'lucide-react'
import { BEACHES } from '@/src/features/properties/lib/discovery.js'
import { cityName } from '../lib/format'

/** /beaches: every beach with its own page, north to south. */
export default function Beaches() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  useEffect(() => {
    document.title = `${t('beach.indexTitle')} | ${t('common.appName')}`
  }, [t])
  return (
    <div className="page container section-tight">
      <h1 className="page-title">{t('beach.indexTitle')}</h1>
      <p className="page-subtitle">{t('beach.indexLead')}</p>
      <ul className="beach-list">
        {BEACHES.map((b) => (
          <li key={b.slug}>
            <Link to={`/beach/${b.slug}`}>
              <Waves size={18} aria-hidden="true" />
              <span>
                <strong>{b.name}</strong>
                <small>{cityName(b.city, lang)}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
