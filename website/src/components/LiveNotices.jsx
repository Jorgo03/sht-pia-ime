import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { notificationCopy, notificationRoute, shouldBanner } from '@/src/features/notifications/lib/feed.js'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'

/**
 * New notifications while the site is open, on any page: a banner in the
 * page, and a browser notification when the tab is in the background and the
 * visitor allowed them (BrowserNotifyToggle). Same rules as the app's
 * NotificationBanner (shouldBanner): only fresh, unread rows, never the chat
 * already on screen.
 */
export default function LiveNotices() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (!user) return
    const ch = supabase
      .channel(`web-live-notices-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, ({ new: row }) => {
        if (!shouldBanner(row, { pathname: window.location.pathname })) return
        const { title, body } = notificationCopy(row, t)
        const route = notificationRoute(row)
        setNotice({ id: row.id, title, body, route, path: window.location.pathname })
        if (document.visibilityState === 'hidden' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            const n = new Notification(title, { body, tag: row.id, icon: '/apple-touch-icon.png' })
            n.onclick = () => {
              window.focus()
              if (route) navigate(route)
              n.close()
            }
          } catch {
            // Some browsers only show notifications from a service worker; the banner is still there.
          }
        }
      })
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [user, t, navigate])

  // A banner leaves on its own, and when the visitor moves to another page.
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(null), 8000)
    return () => clearTimeout(id)
  }, [notice])
  if (!notice || notice.path !== pathname) return null
  return (
    <div className="live-notice" role="status" aria-live="polite">
      <button type="button" className="live-notice-main" onClick={() => {
        setNotice(null)
        navigate(notice.route ?? '/notifications')
      }}>
        <strong>{notice.title}</strong>
        <span>{notice.body}</span>
      </button>
      <button type="button" className="live-notice-close" aria-label={t('common.close')} onClick={() => setNotice(null)}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  )
}
