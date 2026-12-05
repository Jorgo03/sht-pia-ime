import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { BadgeCheck, Ban, Camera, Flag, Grid3x3, Images, KeyRound, MessageCircle, Phone, Share2, Tag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  PROFILE_TABS,
  fetchPublicProfile,
  fetchPublisherCounts,
  fetchPublisherListings,
  isUserId,
  profileInitials,
  publicProfileView,
} from '@/src/features/profiles/lib/publicProfile.js'
import { blockUser, loadBlockedIds, unblockUser } from '@/src/features/safety/lib/safety.js'
import { gradientFor } from '@/src/lib/format.js'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { ErrorState } from '../components/States'
import ReportDialog from '../components/ReportDialog'
import { telUrl, titleOf, whatsappUrl } from '../lib/format'
import { useConfirm } from '../components/ConfirmDialog'
import { usePrice } from '../features/currency'

const TAB_ICONS = { all: Grid3x3, sale: Tag, rent: KeyRound }
const TAB_LABELS = { all: 'publicProfile.statListings', sale: 'publicProfile.statSale', rent: 'publicProfile.statRent' }

// Everyone's public page, agents and clients alike, laid out like an
// Instagram profile (owner, 2026-12-05): photo with the brand ring and the
// counts beside it, name, role, office and phone, Call / WhatsApp / Share,
// then tabs over a three-column grid of square photos. Same as the app
// (app/user/[id].tsx); /agent/<id> opens the same page.
export default function PublicProfile() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const price = usePrice()
  const confirm = useConfirm()
  const { user } = useAuth()
  const valid = isUserId(id)
  const [tab, setTab] = useState('all')
  const prof = useQuery({ queryKey: ['public-profile', id], queryFn: () => fetchPublicProfile(supabase, id), enabled: valid })
  const counts = useQuery({ queryKey: ['publisher-counts', id], queryFn: () => fetchPublisherCounts(supabase, id), enabled: valid, retry: false })
  const listings = useInfiniteQuery({
    queryKey: ['publisher-listings', id, tab],
    enabled: valid,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchPublisherListings(supabase, id, pageParam, tab),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, pg) => n + pg.rows.length, 0)
      return loaded < last.total ? pages.length : undefined
    },
  })
  const [blocked, setBlocked] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const view = publicProfileView(prof.data)
  const homes = listings.data?.pages.flatMap((pg) => pg.rows) ?? []
  const name = view?.name || t('publicProfile.unnamed')
  const self = user?.id === id

  useEffect(() => {
    if (user && valid) loadBlockedIds(supabase).then((ids) => setBlocked(ids.has(id)))
  }, [user, id, valid])
  useEffect(() => {
    document.title = `${view?.name || t('common.profile')} | ${t('common.appName')}`
  }, [view?.name, t])

  if (!valid || (prof.isSuccess && !view)) {
    return (
      <div className="page container section">
        <div className="ig-empty">
          <p>{t('publicProfile.unavailable')}</p>
        </div>
      </div>
    )
  }
  if (prof.isError) {
    return (
      <div className="page container section">
        <ErrorState onRetry={() => prof.refetch()} />
      </div>
    )
  }

  const toggleBlock = async () => {
    if (blocked) return (await unblockUser(supabase, id)) && setBlocked(false)
    if (!(await confirm({ title: t('safety.blockConfirm', { name }), danger: true }))) return
    if (await blockUser(supabase, id)) setBlocked(true)
  }

  const share = async () => {
    const url = `${window.location.origin}/${view?.kind === 'agent' ? 'agent' : 'user'}/${id}`
    try {
      if (navigator.share) return await navigator.share({ title: name, url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Dismissed.
    }
  }

  const countOf = (key) => counts.data?.[key] ?? (key === 'all' ? view?.listingCount : undefined)

  return (
    <div className="page container section ig-page">
      <header className="ig-head">
        <div className="ig-ring">
          {view?.avatarUrl ? (
            <img className="ig-avatar" src={view.avatarUrl} alt="" decoding="async" />
          ) : (
            <span className="ig-avatar ig-initials" aria-hidden="true">{view ? profileInitials(name) : ''}</span>
          )}
        </div>
        <ul className="ig-stats">
          {PROFILE_TABS.map((key) => (
            <li key={key}>
              <button type="button" className="ig-stat" onClick={() => setTab(key)} aria-label={countOf(key) == null ? t(TAB_LABELS[key]) : `${countOf(key)} ${t(TAB_LABELS[key])}`}>
                <strong>{countOf(key) ?? '–'}</strong>
                <span>{t(TAB_LABELS[key])}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="ig-bio">
          <h1 className="ig-name">{prof.isPending ? ' ' : name}</h1>
          {view && (
            <p className={`ig-role${view.kind === 'agent' ? ' is-agent' : ''}`}>
              {view.kind === 'agent' && <BadgeCheck size={15} aria-hidden="true" />}
              {view.kind === 'agent' ? t('publicProfile.agent') : t('auth.roleClient')}
            </p>
          )}
          {view?.office && <p>{view.office}</p>}
          {view?.phone && (
            <a className="ig-phone" href={telUrl(view.phone)} aria-label={t('publicProfile.call', { phone: view.phone })}>
              {view.phone}
            </a>
          )}
        </div>
        {view && (
          <div className="ig-actions">
            {view.phone && (
              <>
                <a className="btn btn-primary" href={telUrl(view.phone)} aria-label={t('publicProfile.call', { phone: view.phone })}>
                  <Phone size={16} aria-hidden="true" />
                  {t('publicProfile.callShort')}
                </a>
                <a className="btn btn-outline" href={whatsappUrl(view.phone, t('publicProfile.whatsappHello', { name }))} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={16} aria-hidden="true" />
                  {t('publicProfile.whatsapp')}
                </a>
              </>
            )}
            <button type="button" className={`btn btn-outline${view.phone ? ' ig-icon-btn' : ''}`} onClick={share} aria-label={t('publicProfile.shareProfile')}>
              <Share2 size={16} aria-hidden="true" />
              {!view.phone && t('publicProfile.shareProfile')}
            </button>
            {copied && <span className="muted small" role="status">{t('detail.linkCopied')}</span>}
          </div>
        )}
        {user && !self && view && (
          <div className="ig-safety">
            <button type="button" className="ig-link" onClick={toggleBlock}>
              <Ban size={14} aria-hidden="true" />
              {blocked ? t('safety.unblockUser') : t('safety.blockUser')}
            </button>
            <button type="button" className="ig-link" onClick={() => setReporting(true)}>
              <Flag size={14} aria-hidden="true" />
              {t('safety.reportUser')}
            </button>
          </div>
        )}
      </header>

      <h2 className="visually-hidden">{t('publicProfile.listingsTitle')}</h2>
      <div className="ig-tabs" role="tablist" aria-label={t('publicProfile.listingsTitle')}>
        {PROFILE_TABS.map((key) => {
          const Icon = TAB_ICONS[key]
          return (
            <button key={key} type="button" role="tab" aria-selected={tab === key} aria-label={t(TAB_LABELS[key])} className="ig-tab" onClick={() => setTab(key)}>
              <Icon size={18} aria-hidden="true" />
              <span className="ig-tab-label" aria-hidden="true">{t(TAB_LABELS[key])}</span>
            </button>
          )
        })}
      </div>

      <div role="tabpanel">
        {listings.isError ? (
          <div className="ig-empty">
            <p>{t('publicProfile.listingsFailed')}</p>
            <ErrorState onRetry={() => listings.refetch()} />
          </div>
        ) : listings.isPending ? (
          <div className="ig-grid" aria-label={t('common.loading')}>
            {Array.from({ length: 6 }, (_, i) => <span key={i} className="ig-tile is-loading" />)}
          </div>
        ) : homes.length === 0 ? (
          <div className="ig-empty">
            <span className="ig-empty-icon"><Camera size={26} aria-hidden="true" /></span>
            <p>{tab === 'all' ? t('publicProfile.empty') : t('publicProfile.emptyTab')}</p>
          </div>
        ) : (
          <>
            <ul className="ig-grid">
              {homes.map((p) => {
                const photo = p.image_urls?.[0]
                const amount = price(p.price, p.currency)
                const title = titleOf(p, lang)
                return (
                  <li key={p.id}>
                    <Link className="ig-tile" to={`/property/${p.id}`} aria-label={`${title}, ${amount}`} style={photo ? undefined : { background: gradientFor(p.id) }}>
                      {photo && <img src={photo} alt="" loading="lazy" decoding="async" />}
                      {(p.image_urls?.length ?? 0) > 1 && <Images className="ig-stack" size={18} aria-hidden="true" />}
                      <span className="ig-price" aria-hidden="true">{amount}</span>
                      <span className="ig-title" aria-hidden="true">{title}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
            {listings.hasNextPage && (
              <div className="load-more">
                <button type="button" className="btn btn-outline" onClick={() => listings.fetchNextPage()} disabled={listings.isFetchingNextPage}>
                  {t('agents.loadMore')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {user && <ReportDialog open={reporting} onClose={() => setReporting(false)} userId={id} />}
    </div>
  )
}
