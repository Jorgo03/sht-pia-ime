import { useEffect, useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ArrowLeftRight } from 'lucide-react'
import { convertAmount, DISPLAY_CURRENCIES, ratesAsOf, ratesMap } from '@/lib/currency.js'
import { formatDate } from '@/src/lib/format.js'
import { supabase } from '../lib/supabase'
import { ErrorState } from '../components/States'
import Select from '../components/Select'

// Lek is quoted in whole units; the others to the cent.
const money = (amount, currency, lang) =>
  new Intl.NumberFormat(lang, { style: 'currency', currency, maximumFractionDigits: currency === 'ALL' ? 0 : 2 }).format(amount)

/**
 * /exchange: lek, euro, dollar and pound at the daily reference rates in
 * public.exchange_rates (the same rates the price display uses). Not a bank
 * rate, and the page says so.
 */
export default function Exchange() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const id = useId()
  const [amount, setAmount] = useState('100')
  const [from, setFrom] = useState('EUR')
  const [to, setTo] = useState('ALL')
  useEffect(() => {
    document.title = `${t('exchange.title')} | ${t('common.appName')}`
  }, [t])

  const rates = useQuery({
    queryKey: ['exchange-rates-detail'],
    staleTime: 6 * 3600e3,
    queryFn: async () => {
      const { data, error } = await supabase.from('exchange_rates').select('currency, per_eur, source, updated_at')
      if (error) throw error
      return { map: ratesMap(data), asOf: ratesAsOf(data) }
    },
  })

  const value = amount.trim() === '' ? NaN : Number(amount.replace(',', '.'))
  const result = rates.data && Number.isFinite(value) && value >= 0 ? convertAmount(value, from, to, rates.data.map) : null
  const one = rates.data ? convertAmount(1, from, to, rates.data.map) : null
  const name = (c) => `${c} · ${t(`exchange.names.${c}`)}`

  return (
    <div className="page container section-tight mortgage-page">
      <h1 className="page-title">{t('exchange.title')}</h1>
      <p className="page-subtitle">{t('exchange.lead')}</p>
      <section className="mortgage exchange" aria-label={t('exchange.title')}>
        <div className="exchange-fields">
          <label className="field" htmlFor={`${id}-amount`}>
            <span>{t('exchange.amount')}</span>
            <input id={`${id}-amount`} className="input" type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="field">
            <span>{t('exchange.fromLabel')}</span>
            <Select className="input" value={from} onChange={(e) => setFrom(e.target.value)} aria-label={t('exchange.fromLabel')}>
              {DISPLAY_CURRENCIES.map((c) => <option key={c} value={c}>{name(c)}</option>)}
            </Select>
          </label>
          <button
            type="button"
            className="btn btn-outline exchange-swap"
            onClick={() => {
              setFrom(to)
              setTo(from)
            }}
            aria-label={t('exchange.swap')}
            title={t('exchange.swap')}
          >
            <ArrowLeftRight size={18} aria-hidden="true" />
          </button>
          <label className="field">
            <span>{t('exchange.toLabel')}</span>
            <Select className="input" value={to} onChange={(e) => setTo(e.target.value)} aria-label={t('exchange.toLabel')}>
              {DISPLAY_CURRENCIES.map((c) => <option key={c} value={c}>{name(c)}</option>)}
            </Select>
          </label>
        </div>
        {rates.isError ? (
          <ErrorState onRetry={() => rates.refetch()} />
        ) : (
          <div className="mortgage-result" aria-live="polite">
            {rates.isPending ? (
              <p className="mortgage-empty">{t('common.loading')}</p>
            ) : result == null ? (
              <p className="mortgage-empty">{Number.isFinite(value) ? t('exchange.failed') : t('exchange.invalid')}</p>
            ) : (
              <>
                <p className="mortgage-monthly">
                  <span>{money(value, from, lang)} =</span>
                  <strong>≈ {money(result, to, lang)}</strong>
                </p>
                {one != null && (
                  <p className="mortgage-empty">
                    {t('exchange.rate', { from, to, rate: new Intl.NumberFormat(lang, { maximumFractionDigits: 4 }).format(one) })}
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {rates.data?.asOf && (
          <p className="mortgage-note">{t('exchange.updated', { date: formatDate(rates.data.asOf.at, lang), source: rates.data.asOf.source ?? '—' })}</p>
        )}
        <p className="mortgage-note">{t('exchange.note')}</p>
      </section>
    </div>
  )
}
