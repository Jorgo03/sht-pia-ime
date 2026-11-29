import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/ui/app-header';
import { GradientBackground } from '@/components/ui/gradient-background';
import { LoadError } from '@/components/ui/load-error';
import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { type AtticoPalette, Fonts, Site } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useTheme } from '@/contexts/theme-context';
import { formatPrice, getLocalizedText } from '@/lib/format';
import { propertyUrl } from '@/lib/site';
import { supabase } from '@/lib/supabase';

interface Lead {
  wanted_id: string;
  city: string | null;
  listing_type: string | null;
  max_price: number | null;
  min_bedrooms: number | null;
  notes: string | null;
  created_at: string;
  property_ids: string[];
}

interface Listing {
  id: string;
  title: string | null;
  title_i18n: Record<string, string> | null;
  price: number | null;
  currency: string | null;
}

/** The open requests that fit your listings (public.my_wanted_leads), and those listings. */
async function fetchLeads(): Promise<{ leads: Lead[]; listings: Record<string, Listing> }> {
  const { data, error } = await supabase.rpc('my_wanted_leads');
  if (error) throw error;
  const leads = (data ?? []) as Lead[];
  const ids = [...new Set(leads.flatMap((l) => l.property_ids ?? []))];
  if (ids.length === 0) return { leads, listings: {} };
  const { data: rows, error: e2 } = await supabase.from('properties').select('id, title, title_i18n, price, currency').in('id', ids);
  if (e2) throw e2;
  return { leads, listings: Object.fromEntries(((rows ?? []) as Listing[]).map((r) => [r.id, r])) };
}

/**
 * Buyer and renter requests that fit your listings: the `wanted_lead`
 * notification opens this. "Send this listing" reaches the person as a
 * message (public.offer_wanted_match); who asked is never shown before that.
 * Same screen as the website's /matches.
 */
export default function MatchesScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { user, loading: authLoading } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { data, isError, refetch } = useQuery({ queryKey: ['wanted-leads', user?.id ?? ''], queryFn: fetchLeads, enabled: !!user, retry: false });
  const [busy, setBusy] = useState<string | null>(null);
  const [sent, setSent] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<string | null>(null);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/notifications' as Href);
  };

  const send = async (lead: Lead, p: Listing) => {
    const key = `${lead.wanted_id}:${p.id}`;
    setBusy(key);
    setFailed(null);
    const title = getLocalizedText(p.title_i18n, lang) || p.title || '';
    const body = t('matches.offer', { title, url: propertyUrl(p.id) });
    const { data: conv, error } = await supabase.rpc('offer_wanted_match', { p_wanted: lead.wanted_id, p_property: p.id, p_body: body });
    setBusy(null);
    if (error || typeof conv !== 'string') return setFailed(key);
    setSent((s) => ({ ...s, [key]: conv }));
  };

  if (!user) return authLoading ? null : <SignInPrompt message={t('messages.loginPrompt')} />;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <AppHeader onBack={goBack} showControls={false} title={`${t('matches.titlePre')} ${t('matches.titleEm')}`} titleIsHeading />
        {isError ? (
          <View style={styles.center}>
            <LoadError onRetry={() => void refetch()} />
          </View>
        ) : !data ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : (
          <FlatList
            data={data.leads}
            keyExtractor={(item) => item.wanted_id}
            contentContainerStyle={[styles.list, { paddingBottom: 24 + insets.bottom }]}
            ListHeaderComponent={<Text style={styles.lead}>{t('matches.lead')}</Text>}
            ListEmptyComponent={
              <View style={styles.empty}>
                <MaterialIcons name="person-search" size={28} color={colors.textSecondary} />
                <Text style={styles.emptyTitle}>{t('matches.empty')}</Text>
                <Text style={styles.emptyText}>{t('matches.emptyHint')}</Text>
              </View>
            }
            renderItem={({ item }) => {
              const facts = [
                Number(item.max_price) > 0 ? t('matches.budget', { price: formatPrice(Number(item.max_price), lang, 'EUR') }) : null,
                Number(item.min_bedrooms) > 0 ? t('matches.beds', { n: item.min_bedrooms }) : null,
              ].filter(Boolean).join(' · ');
              return (
                <View style={styles.card}>
                  <Text style={styles.title}>
                    {item.city || t('web.search.anyCity')}
                    {item.listing_type ? ` · ${t(`search.${item.listing_type}`, { defaultValue: item.listing_type })}` : ''}
                  </Text>
                  {!!facts && <Text style={styles.meta}>{facts}</Text>}
                  {!!item.notes && <Text style={styles.notes}>{item.notes}</Text>}
                  <Text style={styles.meta}>{t('matches.fits')}:</Text>
                  {(item.property_ids ?? []).map((id) => data.listings[id]).filter(Boolean).map((p) => {
                    const key = `${item.wanted_id}:${p.id}`;
                    const title = getLocalizedText(p.title_i18n, lang) || p.title || '';
                    return (
                      <View key={p.id} style={styles.match}>
                        <TouchableOpacity accessibilityRole="link" style={styles.matchText} onPress={() => router.push(`/property/${p.id}` as Href)}>
                          <Text style={styles.matchTitle} numberOfLines={2}>{title}</Text>
                          {p.price != null && <Text style={styles.meta}>{formatPrice(p.price, lang, p.currency)}</Text>}
                        </TouchableOpacity>
                        {sent[key] ? (
                          <TouchableOpacity accessibilityRole="button" style={styles.sent} onPress={() => router.push(`/messages/${sent[key]}` as Href)}>
                            <Text style={styles.sentText}>{t('matches.sent')}</Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity accessibilityRole="button" style={[styles.send, busy === key && styles.busy]} disabled={busy === key} onPress={() => void send(item, p)}>
                            <Text style={styles.sendText}>{busy === key ? t('common.loading') : t('matches.send')}</Text>
                          </TouchableOpacity>
                        )}
                        {failed === key && <Text style={styles.error} accessibilityLiveRegion="polite">{t('matches.failed')}</Text>}
                      </View>
                    );
                  })}
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

const createStyles = (colors: AtticoPalette) =>
  StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
    list: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
    lead: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 20, color: colors.textSecondary, marginBottom: 4 },
    card: { gap: 6, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.primaryLight },
    title: { fontFamily: Fonts.sansBold, fontSize: 16, color: colors.textPrimary },
    meta: { fontFamily: Fonts.sans, fontSize: 13, color: colors.textSecondary },
    notes: { fontFamily: Fonts.sans, fontSize: 14, color: colors.textPrimary },
    match: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
    matchText: { flex: 1, minWidth: 140, minHeight: 44, justifyContent: 'center' },
    matchTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.textPrimary },
    send: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.accent, justifyContent: 'center' },
    sendText: { fontFamily: Fonts.sansSemiBold, fontSize: 14, color: Site.onAccent },
    busy: { opacity: 0.6 },
    sent: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: colors.accent, justifyContent: 'center' },
    sentText: { fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.accentText },
    error: { width: '100%', fontFamily: Fonts.sans, fontSize: 13, color: colors.error },
    empty: { alignItems: 'center', gap: 8, padding: 24, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.primaryLight },
    emptyTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 15, color: colors.textPrimary, textAlign: 'center' },
    emptyText: { fontFamily: Fonts.sans, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  });
