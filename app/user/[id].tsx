import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ActionButton } from '@/components/ui/action-button';
import { AppHeader } from '@/components/ui/app-header';
import { GradientBackground } from '@/components/ui/gradient-background';
import { LoadError } from '@/components/ui/load-error';
import { PageHead } from '@/components/web/page-head';
import { type AtticoPalette, Fonts } from '@/constants/theme';
import { useCurrency } from '@/contexts/currency-context';
import { useTheme } from '@/contexts/theme-context';
import type { Property } from '@/data/types';
import { useHydrated } from '@/hooks/use-hydrated';
import { getLocalizedText, telUrl, whatsappUrl } from '@/lib/format';
import { cardImageUrl } from '@/lib/image';
import { SITE_URL } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import {
  PROFILE_PAGE_SIZE,
  PROFILE_TABS,
  type ProfileTab,
  fetchPublicProfile,
  fetchPublisherCounts,
  fetchPublisherListings,
  isUserId,
  profileInitials,
  publicProfileView,
} from '@/src/features/profiles/lib/publicProfile';

const GRID_COLUMNS = 3;
const GRID_GAP = 2;
const TAB_ICONS: Record<ProfileTab, keyof typeof MaterialIcons.glyphMap> = {
  all: 'grid-on',
  sale: 'sell',
  rent: 'vpn-key',
};
const TAB_LABELS: Record<ProfileTab, string> = {
  all: 'publicProfile.statListings',
  sale: 'publicProfile.statSale',
  rent: 'publicProfile.statRent',
};

/**
 * A person's public profile, laid out like an Instagram profile (owner,
 * 2026-12-05): a round photo with the brand ring and the counts beside it,
 * name, role, office and phone under it, Call / WhatsApp / Share, then tabs
 * (all, for sale, for rent) over a three-column grid of square photos. The
 * person is the id in the address, never the viewer; what may be shown is
 * decided by public_profile() on the server, and only active listings are
 * listed (src/features/profiles/lib/publicProfile.js). Same layout as the
 * website's PublicProfile.jsx.
 */
export default function PublicProfileScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const valid = isUserId(id);
  // Until then the page shows the loading state whatever the address says:
  // the website's pre-render does not know the real id (hooks/use-hydrated).
  const hydrated = useHydrated();
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<ProfileTab>('all');

  const profileQuery = useQuery({
    queryKey: ['profiles', 'public', id],
    queryFn: () => fetchPublicProfile(supabase, id),
    enabled: valid,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const countsQuery = useQuery({
    queryKey: ['properties', 'publisher-counts', id],
    queryFn: () => fetchPublisherCounts(supabase, id),
    enabled: valid,
    staleTime: 60 * 1000,
    retry: false,
  });
  const listingsQuery = useInfiniteQuery({
    queryKey: ['properties', 'publisher', id, tab],
    queryFn: ({ pageParam }) => fetchPublisherListings<Property>(supabase, id, pageParam, tab),
    initialPageParam: 0,
    getNextPageParam: (last, all) => {
      const loaded = all.reduce((n, page) => n + page.rows.length, 0);
      return last.rows.length === PROFILE_PAGE_SIZE && loaded < last.total ? all.length : undefined;
    },
    enabled: valid,
    staleTime: 60 * 1000,
    // supabase-js already retries a failed read 3 times (1 s, 2 s, 4 s); a
    // second round here made an offline visitor wait ~15 s for the retry button.
    retry: false,
  });

  const person = publicProfileView(profileQuery.data ?? null);
  const listings = useMemo(
    () => listingsQuery.data?.pages.flatMap((page) => page.rows) ?? [],
    [listingsQuery.data],
  );
  const name = person?.name ?? t('publicProfile.unnamed');
  const counts = countsQuery.data;

  // Opened from a link with nothing behind it: go Home rather than nowhere.
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/' as Href);
  };

  const call = () => {
    if (person?.phone) Linking.openURL(telUrl(person.phone)).catch(() => {});
  };
  const whatsapp = () => {
    if (person?.phone) Linking.openURL(whatsappUrl(person.phone, t('publicProfile.whatsappHello', { name }))).catch(() => {});
  };
  const share = () => {
    const url = `${SITE_URL}/${person?.kind === 'agent' ? 'agent' : 'user'}/${id}`;
    // Android's share sheet ignores `url`, so the link rides in `message` there.
    Share.share(Platform.OS === 'ios' ? { message: name, url } : { message: `${name}\n${url}` }).catch(() => {});
  };

  const header = (
    <AppHeader onBack={goBack} showControls={false} title={person?.name ?? t('common.profile')} titleIsHeading={false} />
  );

  if (hydrated && (!valid || (profileQuery.isSuccess && !person))) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container} edges={['top']}>
          {header}
          <View style={styles.center}>
            <MaterialIcons name="person-off" size={36} color={colors.textSecondary} />
            <Text style={styles.centerText} accessibilityLiveRegion="polite">{t('publicProfile.unavailable')}</Text>
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  if (profileQuery.isError) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container} edges={['top']}>
          {header}
          <View style={styles.center}>
            <LoadError onRetry={() => void profileQuery.refetch()} />
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  const stat = (key: ProfileTab) => {
    const n = counts?.[key] ?? (key === 'all' ? person?.listingCount : undefined);
    const label = t(TAB_LABELS[key]);
    return (
      <Pressable
        key={key}
        style={styles.stat}
        onPress={() => setTab(key)}
        accessibilityRole="button"
        accessibilityLabel={n == null ? label : `${n} ${label}`}
        hitSlop={4}>
        <Text style={styles.statNumber}>{n ?? '–'}</Text>
        <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
      </Pressable>
    );
  };

  const profileHead = person ? (
    <View style={styles.head}>
      <View style={styles.topRow}>
        <LinearGradient
          colors={[colors.accent, colors.accentEnd]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={styles.ring}>
          <View style={[styles.ringGap, { backgroundColor: colors.primary }]}>
            {person.avatarUrl ? (
              <Image source={{ uri: person.avatarUrl }} style={styles.avatar} contentFit="cover" accessibilityIgnoresInvertColors />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{profileInitials(person.name)}</Text>
              </View>
            )}
          </View>
        </LinearGradient>
        <View style={styles.stats}>{PROFILE_TABS.map(stat)}</View>
      </View>

      <View style={styles.bio}>
        <Text style={styles.name} accessibilityRole="header" numberOfLines={2}>
          {name}
        </Text>
        <View style={styles.roleRow}>
          {person.kind === 'agent' && <MaterialIcons name="verified" size={14} color={colors.accent} />}
          <Text style={[styles.role, person.kind === 'agent' && styles.roleAgent]}>
            {person.kind === 'agent' ? t('publicProfile.agent') : t('auth.roleClient')}
          </Text>
        </View>
        {person.kind === 'agent' && person.office ? (
          <Text style={styles.bioText} numberOfLines={2}>{person.office}</Text>
        ) : null}
        {person.phone ? (
          <Text
            style={styles.phone}
            onPress={call}
            accessibilityRole="link"
            accessibilityLabel={t('publicProfile.call', { phone: person.phone })}>
            {person.phone}
          </Text>
        ) : null}
      </View>

      <View style={styles.actions}>
        {person.phone ? (
          <>
            <Pressable
              style={({ pressed }) => [styles.action, styles.actionPrimary, pressed && styles.pressed]}
              onPress={call}
              accessibilityRole="button"
              accessibilityLabel={t('publicProfile.call', { phone: person.phone })}>
              <MaterialIcons name="phone" size={16} color="#fff" />
              <Text style={[styles.actionText, styles.actionTextPrimary]}>{t('publicProfile.callShort')}</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              onPress={whatsapp}
              accessibilityRole="button">
              <MaterialIcons name="chat" size={16} color={colors.textPrimary} />
              <Text style={styles.actionText}>{t('publicProfile.whatsapp')}</Text>
            </Pressable>
          </>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.action, styles.actionIcon, !person.phone && styles.actionWide, pressed && styles.pressed]}
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel={t('publicProfile.shareProfile')}>
          <MaterialIcons name="ios-share" size={18} color={colors.textPrimary} />
          {!person.phone && <Text style={styles.actionText}>{t('publicProfile.shareProfile')}</Text>}
        </Pressable>
      </View>
    </View>
  ) : (
    <View style={[styles.head, styles.topRow]} accessibilityLabel={t('common.loading')}>
      <View style={[styles.ring, styles.placeholder]} />
      <View style={styles.loadingBars}>
        <View style={[styles.bar, { width: '70%' }]} />
        <View style={[styles.bar, { width: '45%' }]} />
      </View>
    </View>
  );

  const tabs = (
    <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel={t('publicProfile.listingsTitle')}>
      {PROFILE_TABS.map((key) => {
        const on = tab === key;
        return (
          <Pressable
            key={key}
            style={[styles.tab, on && styles.tabOn]}
            onPress={() => setTab(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t(TAB_LABELS[key])}>
            <MaterialIcons name={TAB_ICONS[key]} size={20} color={on ? colors.textPrimary : colors.textSecondary} />
          </Pressable>
        );
      })}
    </View>
  );

  const empty = listingsQuery.isPending ? (
    <View style={styles.skeletonGrid} accessibilityLabel={t('common.loading')}>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={[styles.skeletonTile, styles.placeholder]} />
      ))}
    </View>
  ) : listingsQuery.isError ? (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyText}>{t('publicProfile.listingsFailed')}</Text>
      <LoadError onRetry={() => void listingsQuery.refetch()} />
    </View>
  ) : (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIcon}>
        <MaterialIcons name="photo-camera" size={28} color={colors.textPrimary} />
      </View>
      <Text style={styles.emptyText}>{tab === 'all' ? t('publicProfile.empty') : t('publicProfile.emptyTab')}</Text>
    </View>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <PageHead title={person?.name ?? t('common.profile')} />
        {header}
        <FlatList
          testID="public-profile"
          data={listings}
          keyExtractor={(item) => item.id}
          numColumns={GRID_COLUMNS}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              {profileHead}
              {tabs}
            </View>
          }
          ListEmptyComponent={empty}
          ListFooterComponent={
            listingsQuery.hasNextPage ? (
              <View style={styles.footer}>
                <ActionButton
                  variant="secondary"
                  title={listingsQuery.isFetchingNextPage ? t('common.loading') : t('agents.loadMore')}
                  disabled={listingsQuery.isFetchingNextPage}
                  onPress={() => void listingsQuery.fetchNextPage()}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => <GridTile property={item} styles={styles} />}
        />
      </SafeAreaView>
    </GradientBackground>
  );
}

type Styles = ReturnType<typeof createStyles>;

/** One square of the grid: the first photo, its price, and a stack mark when there are more photos. */
const GridTile = memo(function GridTile({ property, styles }: { property: Property; styles: Styles }) {
  const router = useRouter();
  const { i18n } = useTranslation();
  const { formatListingPrice } = useCurrency();
  const title = getLocalizedText(property.title_i18n, i18n.language) || property.title;
  const price = formatListingPrice(property.price, property.currency);
  const photo = property.image_urls?.[0];
  const several = (property.image_urls?.length ?? 0) > 1;
  return (
    <Pressable
      style={({ pressed }) => [styles.tileBox, pressed && styles.pressed]}
      onPress={() => router.push(`/property/${property.id}` as Href)}
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${price}`}>
      {photo ? (
        <Image
          accessibilityLabel={title}
          source={{ uri: cardImageUrl(photo, 240) }}
          // A reused grid cell never flashes the previous listing's photo.
          recyclingKey={property.id}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.noPhoto]}>
          <MaterialIcons name="home" size={28} color="rgba(255,255,255,0.85)" />
        </View>
      )}
      {several && <MaterialIcons name="collections" size={16} color="#fff" style={styles.stackMark} />}
      <View style={styles.priceTag}>
        <Text style={styles.priceText} numberOfLines={1}>{price}</Text>
      </View>
    </Pressable>
  );
});

const createStyles = (colors: AtticoPalette) =>
  StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingHorizontal: 32 },
    centerText: { fontFamily: Fonts.sans, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
    head: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 14 },
    topRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
    ring: { width: 92, height: 92, borderRadius: 46, padding: 3 },
    ringGap: { flex: 1, borderRadius: 43, padding: 3 },
    avatar: {
      flex: 1,
      borderRadius: 40,
      backgroundColor: colors.accent,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    avatarText: { fontFamily: Fonts.sansBold, fontSize: 26, color: '#fff' },
    stats: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
    stat: { alignItems: 'center', minWidth: 64, paddingVertical: 4 },
    statNumber: { fontFamily: Fonts.sansBold, fontSize: 18, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
    statLabel: { fontFamily: Fonts.sans, fontSize: 13, color: colors.textPrimary },
    bio: { gap: 3 },
    name: { fontFamily: Fonts.sansBold, fontSize: 16, lineHeight: 21, color: colors.textPrimary },
    roleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    role: { fontFamily: Fonts.sans, fontSize: 13, color: colors.textSecondary },
    roleAgent: { color: colors.accentText },
    bioText: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 19, color: colors.textPrimary },
    phone: { alignSelf: 'flex-start', fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.accentText, paddingVertical: 2 },
    actions: { flexDirection: 'row', gap: 6 },
    action: {
      flex: 1,
      minHeight: 40,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderRadius: 10,
      backgroundColor: colors.glass,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      paddingHorizontal: 10,
    },
    actionPrimary: { backgroundColor: colors.accentSolid, borderColor: colors.accentSolid },
    actionIcon: { flex: 0, width: 44 },
    actionWide: { flex: 1, width: undefined },
    actionText: { fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.textPrimary },
    actionTextPrimary: { color: '#fff' },
    pressed: { opacity: 0.7 },
    tabs: {
      flexDirection: 'row',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      marginBottom: GRID_GAP,
    },
    tab: {
      flex: 1,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
      borderTopWidth: 1.5,
      borderTopColor: 'transparent',
      marginTop: -StyleSheet.hairlineWidth,
    },
    tabOn: { borderTopColor: colors.textPrimary },
    gridRow: { gap: GRID_GAP, marginBottom: GRID_GAP },
    // flex shares the row after the gaps; the cap keeps a lone last tile one column wide.
    tileBox: {
      flex: 1,
      maxWidth: `${100 / GRID_COLUMNS}%`,
      aspectRatio: 1,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    noPhoto: { backgroundColor: colors.accentSolid, alignItems: 'center', justifyContent: 'center' },
    stackMark: {
      position: 'absolute',
      top: 6,
      right: 6,
      textShadowColor: 'rgba(0,0,0,0.5)',
      textShadowRadius: 3,
    },
    priceTag: {
      position: 'absolute',
      left: 5,
      bottom: 5,
      maxWidth: '90%',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      backgroundColor: 'rgba(0,0,0,0.6)',
    },
    priceText: { fontFamily: Fonts.sansSemiBold, fontSize: 12, color: '#fff', fontVariant: ['tabular-nums'] },
    skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
    skeletonTile: { width: '32.9%', aspectRatio: 1 },
    placeholder: { backgroundColor: colors.border },
    loadingBars: { flex: 1, gap: 10 },
    bar: { height: 12, borderRadius: 6, backgroundColor: colors.border },
    emptyBox: { alignItems: 'center', gap: 12, paddingVertical: 40, paddingHorizontal: 32 },
    emptyIcon: {
      width: 62,
      height: 62,
      borderRadius: 31,
      borderWidth: 2,
      borderColor: colors.textPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: { fontFamily: Fonts.sans, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
    footer: { paddingHorizontal: 16, paddingTop: 12 },
  });
