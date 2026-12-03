import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CITY_SLUGS, HIGHLIGHT_CITIES, initialsOf } from '@/src/features/properties/lib/discovery.js'
import SearchPanel from '../components/SearchPanel'
import HeroTypewriter from '../components/HeroTypewriter'
import PropertyCard, { CardSkeleton } from '../components/PropertyCard'
import { ErrorState } from '../components/States'
import { getAgentDirectory, getCityTiles, getProperties, getPropertiesByIds } from '../lib/api'
import { recentlyViewedIds } from '../features/listing'
import { cityName } from '../lib/format'
import { useAuth } from '../auth/AuthContext'

function Hero() {
  const { t } = useTranslation()
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img
        className="hero-photo"
        src="/images/hero-1280.webp"
        srcSet="/images/hero-720.webp 720w, /images/hero-1280.webp 1280w, /images/hero-2400.webp 2400w"
        sizes="100vw"
        alt=""
        fetchPriority="high"
      />
      <div className="hero-shade" />
      <div className="container hero-inner">
        <HeroTypewriter />
        <p className="hero-lead">{t('site.hero.lead')}</p>
        <SearchPanel />
      </div>
    </section>
  )
}

function SectionHead({ id, title, lead, action }) {
  return (
    <div className="section-head">
      <div>
        <h2 id={id}>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
      {action}
    </div>
  )
}

function Latest() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['latest'], queryFn: () => getProperties({}, 0, 8) })
  return (
    <section className="section" aria-labelledby="latest-title">
      <div className="container">
        <SectionHead
          id="latest-title"
          title={t('site.listings.title')}
          action={
            <Link to="/search" className="text-link">
              {t('web.seeAll')}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          }
        />
        {q.isError ? (
          <ErrorState onRetry={() => q.refetch()} />
        ) : (
          <div className="grid">
            {q.isPending
              ? Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} />)
              : q.data.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        )}
      </div>
    </section>
  )
}

function Cities() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  // The tiles and their photos show at once; each count fills in when it arrives.
  const q = useQuery({ queryKey: ['cities'], queryFn: getCityTiles })
  const counts = new Map((q.data ?? []).map((c) => [c.city, c.count]))
  return (
    <section className="section is-stone" aria-labelledby="cities-title">
      <div className="container">
        <SectionHead id="cities-title" title={t('web.cities.title')} />
        <ul className="cities">
          {HIGHLIGHT_CITIES.map((city) => (
            <li key={city}>
              <Link to={`/city/${CITY_SLUGS[city]}`} className="city">
                <img src={`/images/cities/${CITY_SLUGS[city]}.webp`} alt="" width="800" height="600" loading="lazy" decoding="async" />
                <span className="city-name">{cityName(city, lang)}</span>
                {counts.has(city) && <span className="city-count">{t('search.results', { count: counts.get(city) })}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Agents() {
  const { session } = useAuth()
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['agents'], queryFn: getAgentDirectory })
  // Before the first agency joins: the invitation alone, full width, instead
  // of an empty list beside it.
  const none = q.isSuccess && q.data.length === 0
  return (
    <section id="agents" className="section" aria-labelledby={none ? 'join-title' : 'agents-title'}>
      <div className={`container agents${none ? ' is-empty' : ''}`}>
        {!none && <div>
          <SectionHead id="agents-title" title={t('web.agents.title')} lead={t('web.agents.body')} />
          {q.isError ? (
            <ErrorState onRetry={() => q.refetch()} />
          ) : q.isPending ? (
            <ul className="agent-list" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <li key={i} className="agent is-skeleton" />
              ))}
            </ul>
          ) : q.data.length === 0 ? (
            null
          ) : (
            <ul className="agent-list">
              {q.data.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Link to={`/agent/${a.id}`} className="agent">
                  {a.avatar ? (
                    <img src={a.avatar} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="agent-initials" aria-hidden="true">
                      {initialsOf(a.title)}
                    </span>
                  )}
                  <div>
                    <p className="agent-name">{a.title}</p>
                    {a.subtitle && <p className="agent-sub">{a.subtitle}</p>}
                    <p className="agent-sub">{t('search.results', { count: a.listings })}</p>
                  </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>}
        <aside className="join" aria-labelledby="join-title">
          <h3 id="join-title">{t('web.agents.joinTitle')}</h3>
          <p>{t('web.agents.joinBody')}</p>
          {/* Listing works on the website too, not only in the app (item 19). */}
          <div className="row-actions">
            <Link to={session ? '/listing/new' : '/signup?role=agent'} className="btn btn-primary">
              {t('site.listHome')}
            </Link>
            <Link to={{ hash: '#app' }} className="btn btn-outline">
              {t('web.nav.app')}
            </Link>
          </div>
        </aside>
      </div>
    </section>
  )
}

// The homes this visitor opened last, as on the app's Home (this browser only).
function RecentlyViewed() {
  const { t } = useTranslation()
  const [ids] = useState(recentlyViewedIds)
  const q = useQuery({ queryKey: ['recent', ids], enabled: ids.length > 0, queryFn: () => getPropertiesByIds(ids.slice(0, 6)) })
  if (ids.length === 0 || q.isError || (q.data && q.data.length === 0)) return null
  return (
    <section className="section" aria-labelledby="recent-title">
      <div className="container">
        <SectionHead id="recent-title" title={t('common.recentlyViewed')} />
        <div className="grid">
          {q.isPending
            ? Array.from({ length: Math.min(ids.length, 3) }, (_, i) => <CardSkeleton key={i} />)
            : q.data.map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const { t } = useTranslation()
  useEffect(() => {
    document.title = `${t('common.appName')} | ${t('site.hero.title')} ${t('site.hero.titleEm')}`
  }, [t])
  return (
    <>
      <Hero />
      <RecentlyViewed />
      <Latest />
      <Cities />
      <Agents />
    </>
  )
}
