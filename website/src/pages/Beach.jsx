import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { SlidersHorizontal } from 'lucide-react'
import { beachForSlug } from '@/src/features/properties/lib/discovery.js'
import PropertyCard, { CardSkeleton } from '../components/PropertyCard'
import { EmptyState, ErrorState } from '../components/States'
import { getProperties, getPropertiesCount, PAGE_SIZE } from '../lib/api'
import { cityName } from '../lib/format'
import NotFound from './NotFound'

/** One beach's page (/beach/golem): its town's listings in that zone. Same shape as a city page. */
export default function Beach() {
  const { slug } = useParams()
  const beach = beachForSlug(slug)
  return beach ? <BeachPage beach={beach} /> : <NotFound />
}

function BeachPage({ beach }) {
  const { t, i18n } = useTranslation()
  const city = cityName(beach.city, i18n.resolvedLanguage)
  const filters = { city: beach.city, zone: beach.zone }
  const list = useInfiniteQuery({
    queryKey: ['search', filters],
    queryFn: ({ pageParam }) => getProperties(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined),
  })
  const count = useQuery({ queryKey: ['count', filters], queryFn: () => getPropertiesCount(filters) })
  const homes = list.data?.pages.flat() ?? []
  const q = `city=${encodeURIComponent(beach.city)}&zone=${encodeURIComponent(beach.zone)}`

  useEffect(() => {
    document.title = `${t('beach.title', { beach: beach.name })} | ${t('common.appName')}`
  }, [t, beach.name])

  return (
    <div className="page">
      <section className="container section-tight" aria-labelledby="beach-title">
        <Link className="text-link" to="/beaches">{t('beach.indexTitle')}</Link>
        <h1 id="beach-title" className="page-title">{t('beach.title', { beach: beach.name })}</h1>
        <p className="page-subtitle">{t('beach.lead', { beach: beach.name, city })}</p>
        <div className="city-hero-actions">
          <Link className="btn btn-primary" to={`/search?${q}&deal=sale`}>{t('web.city.forSale')}</Link>
          <Link className="btn btn-outline" to={`/search?${q}&deal=rent`}>{t('web.city.forRent')}</Link>
          <Link className="btn btn-outline" to={`/search?${q}`}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            {t('web.city.moreFilters')}
          </Link>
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
          <EmptyState title={t('beach.empty', { beach: beach.name })} hint={t('web.city.emptyHint')}>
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
