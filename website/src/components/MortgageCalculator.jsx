import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MORTGAGE_DEFAULTS, MORTGAGE_LIMITS, mortgageEstimate } from '@/src/features/properties/lib/mortgage.js'
import { formatPrice } from '../lib/format'

/**
 * Monthly payment estimate (DuaShpi's "Llogaritësi i Kredisë" equivalent).
 * On a sale listing the price comes from the listing; on /mortgage it starts
 * empty. Every field is editable and the result updates as you type.
 */
export default function MortgageCalculator({ price = '', currency = 'EUR', title }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const id = useId()
  const [f, setF] = useState(() => ({
    price: price === '' || price == null ? '' : String(Math.round(Number(price))),
    downPercent: String(MORTGAGE_DEFAULTS.downPercent),
    ratePercent: String(MORTGAGE_DEFAULTS.ratePercent),
    years: String(MORTGAGE_DEFAULTS.years),
  }))
  const set = (key) => (ev) => setF((prev) => ({ ...prev, [key]: ev.target.value }))
  const e = mortgageEstimate(f)
  const money = (n) => formatPrice(Math.round(n), lang, currency)

  const field = (key, label, extra) => (
    <label className="field" htmlFor={`${id}-${key}`}>
      <span>{label}</span>
      <input id={`${id}-${key}`} className="input" type="number" inputMode="decimal" value={f[key]} onChange={set(key)} {...extra} />
    </label>
  )

  return (
    <section className="mortgage" aria-labelledby={title ? `${id}-title` : undefined} aria-label={title ? undefined : t('mortgage.title')}>
      {title && <h2 id={`${id}-title`}>{title}</h2>}
      <div className="mortgage-fields">
        {field('price', `${t('mortgage.price')} (${currency === 'ALL' ? 'Lek' : '€'})`, { min: 0, step: 1000 })}
        {field('downPercent', t('mortgage.down'), { min: 0, max: 99, step: 1 })}
        {field('ratePercent', t('mortgage.rate'), { min: 0, max: MORTGAGE_LIMITS.maxRatePercent, step: 0.1 })}
        {field('years', t('mortgage.years'), { min: 1, max: MORTGAGE_LIMITS.maxYears, step: 1 })}
      </div>
      <div className="mortgage-result" aria-live="polite">
        {e ? (
          <>
            <p className="mortgage-monthly">
              <span>{t('mortgage.monthly')}</span>
              <strong>{money(e.monthly)}</strong>
            </p>
            <dl className="mortgage-facts">
              <div><dt>{t('mortgage.loan')}</dt><dd>{money(e.loan)}</dd></div>
              <div><dt>{t('mortgage.downPayment')}</dt><dd>{money(e.downPayment)}</dd></div>
              <div><dt>{t('mortgage.interest')}</dt><dd>{money(e.interest)}</dd></div>
              <div><dt>{t('mortgage.total')}</dt><dd>{money(e.total)}</dd></div>
            </dl>
          </>
        ) : (
          <p className="mortgage-empty">{t(f.price.trim() === '' ? 'mortgage.start' : 'mortgage.invalid')}</p>
        )}
      </div>
      <p className="mortgage-note">{t('mortgage.note')}</p>
    </section>
  )
}
