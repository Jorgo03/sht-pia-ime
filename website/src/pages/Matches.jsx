import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatRelativeTime } from '@/src/lib/format.js'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'
import { EmptyState, ErrorState } from '../components/States'
import BrowserNotifyToggle from '../components/BrowserNotifyToggle'
import { cityName, formatPrice, titleOf } from '../lib/format'

// Buyer and renter requests that fit the reader's own listings (the
// `wanted_lead` notification opens this). The database decides what fits
// (public.my_wanted_leads) and never says who asked: "Send this listing"
// reaches them as a message (public.offer_wanted_match), as in the app
// (app/matches.tsx).
export default function Matches() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const { user, ready } = useAuth()
  const [state, setState] = useState({ status: 'loading', leads: [], listings: {} })
  const [sending, setSending] = useState(null)
  const [sent, setSent] = useState({})
  const [failed, setFailed] = useState(null)

  const load = useCallback(async () => {
    if (!user) return
    const { data, error } = await supabase.rpc('my_wanted_leads')
    if (error) return setState((s) => ({ ...s, status: 'error' }))
    const ids = [...new Set((data ?? []).flatMap((l) => l.property_ids ?? []))]
    let listings = {}
    if (ids.length) {
      const { data: rows, error: e2 } = await supabase.from('properties').select('id, title, title_i18n, price, currency, listing_type').in('id', ids)
      if (e2) return setState((s) => ({ ...s, status: 'error' }))
      listings = Object.fromEntries((rows ?? []).map((r) => [r.id, r]))
    }
    setState({ status: 'ready', leads: data ?? [], listings })
  }, [user])

  useEffect(() => {
    load()
  }, [load])
  useEffect(() => {
    document.title = `${t('matches.titlePre')} ${t('matches.titleEm')} | ${t('common.appName')}`
  }, [t])

  if (ready && !user) return <Navigate to="/login?next=/matches" replace />

  const send = async (lead, p) => {
    const key = `${lead.wanted_id}:${p.id}`
    setSending(key)
    setFailed(null)
    const body = t('matches.offer', { title: titleOf(p, lang), url: `${window.location.origin}/property/${p.id}` })
    const { data, error } = await supabase.rpc('offer_wanted_match', { p_wanted: lead.wanted_id, p_property: p.id, p_body: body })
    setSending(null)
    if (error || !data) return setFailed(key)
    setSent((s) => ({ ...s, [key]: data }))
  }

  return (
    <div className="page container section narrow">
      <div className="section-head">
        <div>
          <h1 className="page-title">{t('matches.titlePre')} {t('matches.titleEm')}</h1>
          <p className="muted">{t('matches.lead')}</p>
        </div>
      </div>
      <BrowserNotifyToggle />
      {state.status === 'error' ? (
        <ErrorState onRetry={load} />
      ) : state.status === 'loading' ? (
        <ul className="viewings" aria-hidden="true">{[0, 1].map((i) => <li key={i} className="viewing is-skeleton" />)}</ul>
      ) : state.leads.length === 0 ? (
        <EmptyState title={t('matches.empty')} hint={t('matches.emptyHint')} />
      ) : (
        <ul className="viewings">
          {state.leads.map((lead) => (
            <li key={lead.wanted_id} className="viewing">
              <strong>
                {cityName(lead.city, lang) || t('web.search.anyCity')} · {t(`search.${lead.listing_type}`, { defaultValue: lead.listing_type ?? '' })}
              </strong>
              <p className="muted small">
                {[
                  Number(lead.max_price) > 0 && t('matches.budget', { price: formatPrice(lead.max_price, lang, 'EUR') }),
                  Number(lead.min_bedrooms) > 0 && t('matches.beds', { n: lead.min_bedrooms }),
                  formatRelativeTime(lead.created_at, lang),
                ].filter(Boolean).join(' · ')}
              </p>
              {lead.notes && <p className="viewing-notes">{lead.notes}</p>}
              <p className="muted small">{t('matches.fits')}:</p>
              <ul className="match-list">
                {(lead.property_ids ?? []).map((id) => state.listings[id]).filter(Boolean).map((p) => {
                  const key = `${lead.wanted_id}:${p.id}`
                  return (
                    <li key={p.id} className="match-row">
                      <span>
                        <Link to={`/property/${p.id}`}>{titleOf(p, lang)}</Link> <span className="muted small">{formatPrice(p.price, lang, p.currency)}</span>
                      </span>
                      {sent[key] ? (
                        <Link className="btn btn-outline btn-sm" to={`/messages/${sent[key]}`}>{t('matches.sent')}</Link>
                      ) : (
                        <button type="button" className="btn btn-primary btn-sm" disabled={sending === key} onClick={() => send(lead, p)}>
                          <Send size={14} aria-hidden="true" />
                          {t('matches.send')}
                        </button>
                      )}
                      {failed === key && <span className="form-error" role="alert">{t('matches.failed')}</span>}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
