import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import MortgageCalculator from '../components/MortgageCalculator'

/** /mortgage: the calculator on its own, for anyone planning a purchase. */
export default function Mortgage() {
  const { t } = useTranslation()
  useEffect(() => {
    document.title = `${t('mortgage.title')} | ${t('common.appName')}`
  }, [t])
  return (
    <div className="page container section-tight mortgage-page">
      <h1 className="page-title">{t('mortgage.title')}</h1>
      <p className="page-subtitle">{t('mortgage.lead')}</p>
      <MortgageCalculator />
    </div>
  )
}
