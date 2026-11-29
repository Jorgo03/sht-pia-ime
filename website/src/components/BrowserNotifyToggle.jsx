import { useState } from 'react'
import { BellRing } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const supported = () => typeof window !== 'undefined' && 'Notification' in window

/**
 * Asks the browser for permission to show notifications (it only allows
 * asking from a click). LiveNotices then shows one for each new
 * notification while the site is open in a tab.
 */
export default function BrowserNotifyToggle() {
  const { t } = useTranslation()
  const [perm, setPerm] = useState(() => (supported() ? Notification.permission : 'unsupported'))
  if (perm === 'unsupported') return null
  if (perm === 'granted') return <p className="muted small notify-state">{t('notifications.browser.on')}</p>
  if (perm === 'denied') return <p className="muted small notify-state">{t('notifications.browser.blocked')}</p>
  return (
    <button type="button" className="btn btn-outline btn-sm notify-state" onClick={async () => setPerm(await Notification.requestPermission())}>
      <BellRing size={16} aria-hidden="true" />
      {t('notifications.browser.enable')}
    </button>
  )
}
