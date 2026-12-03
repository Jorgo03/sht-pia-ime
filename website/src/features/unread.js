import { useEffect, useId } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthContext'

// Unread notifications and unread chat messages for the header badges, as
// the app counts them (contexts/notifications-context.tsx,
// hooks/use-unread-messages.ts). Live through Supabase realtime, read again
// when the tab comes back (react-query's refetch on focus), and cleared at
// once when the Notifications page marks rows read (invalidateUnread).
// Bug-fix pass 2026-12-03, item 6.

export const UNREAD_KEY = ['unread']

async function countNotifications(userId) {
  const { count, error } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).is('read_at', null)
  if (error) throw error
  return count ?? 0
}

async function countMessages(userId) {
  const { data, error } = await supabase
    .from('conversations')
    .select('client_id, agent_id, unread_for_client, unread_for_agent')
    .or(`and(client_id.eq.${userId},unread_for_client.gt.0),and(agent_id.eq.${userId},unread_for_agent.gt.0)`)
    .limit(1000)
  if (error) throw error
  return (data ?? []).reduce((sum, c) => sum + ((c.client_id === userId ? c.unread_for_client : c.unread_for_agent) ?? 0), 0)
}

/** { notifications, messages } for the signed-in visitor; zeros when signed out. */
export function useUnreadCounts() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id ?? null
  const instance = useId()
  const notifications = useQuery({ queryKey: [...UNREAD_KEY, 'notifications', userId], queryFn: () => countNotifications(userId), enabled: !!userId, staleTime: 30_000, refetchOnWindowFocus: true })
  const messages = useQuery({ queryKey: [...UNREAD_KEY, 'messages', userId], queryFn: () => countMessages(userId), enabled: !!userId, staleTime: 30_000, refetchOnWindowFocus: true })

  useEffect(() => {
    if (!userId) return
    const refresh = () => queryClient.invalidateQueries({ queryKey: UNREAD_KEY })
    const ch = supabase
      .channel(`web-unread-${userId}-${instance}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, refresh)
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [userId, instance, queryClient])

  return { notifications: userId ? notifications.data ?? 0 : 0, messages: userId ? messages.data ?? 0 : 0 }
}

/** After marking notifications or a chat read: the badges update without waiting for realtime. */
export function invalidateUnread(queryClient) {
  return queryClient.invalidateQueries({ queryKey: UNREAD_KEY })
}

/** "9+" past nine, as in the app. */
export const badgeText = (n) => (n > 9 ? '9+' : String(n))
