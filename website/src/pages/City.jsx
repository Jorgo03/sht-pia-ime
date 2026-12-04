import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { SlidersHorizontal } from 'lucide-react'
import { CITY_SLUGS, cityForSlug } from '@/src/features/properties/lib/discovery.js'
import PropertyCard, { CardSkeleton } from '../components/PropertyCard'
import { EmptyState, ErrorState } from '../components/States'
import { getProperties, getPropertiesCount, PAGE_SIZE } from '../lib/api'
import { cityName } from '../lib/format'
import NotFound from './NotFound'

/** One city's own page (/city/durres): its landmark, its homes, sale or rent in one tap. */
export default function City() {
  const { slug } = useParams()
  const city = cityForSlug(slug)
  return city ? <CityPage city={city} /> : <NotFound />
}

function CityPage({ city }) {
  const { t, i18n } = useTranslation()
  const name = cityName(city, i18n.resolvedLanguage)
  const filters = { city }
  const list = useInfiniteQuery({
    queryKey: ['search', filters],
    queryFn: ({ pageParam }) => getProperties(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined),
  })
  const count = useQuery({ queryKey: ['count', filters], queryFn: () => getPropertiesCount(filters) })
  const homes = list.data?.pages.flat() ?? []
  const q = `city=${encodeURIComponent(city)}`

  useEffect(() => {
    document.title = `${t('web.city.title', { city: name })} | ${t('common.appName')}`
  }, [t, name])

  return (
    <div className="page">
      <section className="city-hero" aria-labelledby="city-title">
        <img className="city-hero-photo" src={`/images/cities/${CITY_SLUGS[city]}.webp`} alt="" width="800" height="600" decoding="async" fetchPriority="high" />
        <div className="container">
          <h1 id="city-title" className="page-title">{t('web.city.title', { city: name })}</h1>
          <p className="city-hero-lead">{t('web.city.lead', { city: name })}</p>
          <div className="city-hero-actions">
            <Link className="btn btn-primary" to={`/search?${q}&deal=sale`}>{t('web.city.forSale')}</Link>
            <Link className="btn btn-outline" to={`/search?${q}&deal=rent`}>{t('web.city.forRent')}</Link>
            <Link className="btn btn-outline" to={`/search?${q}`}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              {t('web.city.moreFilters')}
            </Link>
          </div>
        </div>
      </section>
      <div className="container section-tight">
        <h2 className="results-bar results-count" aria-live="polite">{count.data != null ? t('search.results', { count: count.data }) : ' '}</h2>
        {list.isError ? (
          <ErrorState onRetry={() => list.refetch()} />
        ) : list.isPending ? (
          <div className="grid">
            {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : homes.length === 0 ? (
          <EmptyState title={t('web.city.empty', { city: name })} hint={t('web.city.emptyHint')}>
            <Link className="btn btn-primary" to="/wanted">{t('wanted.postCta')}</Link>
          </EmptyState>
        ) : (
          <>
            <div className="grid">
              {homes.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
            {list.hasNextPage && (
              <div className="load-more">
                <button type="button" className="btn btn-outline" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
                  {t('common.loadMore')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
