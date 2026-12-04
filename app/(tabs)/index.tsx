import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AgentRail } from '@/components/home/agent-rail';
import { CityRail } from '@/components/home/city-rail';
import { useTabBarClearance } from '@/components/liquid-tab-bar';
import { NotificationInvite } from '@/components/notifications/notification-invite';
import { FeaturedPropertyCard } from '@/components/property/featured-property-card';
import { PropertyCard, getCompactCardSnapInterval } from '@/components/property/property-card';
import { PropertyRow } from '@/components/property/property-row';
import { Chip } from '@/components/ui/chip';
import { GradientBackground } from '@/components/ui/gradient-background';
import { RiseIn } from '@/components/ui/motion';
import { DailyRates } from '@/components/home/daily-rates';
import { AppHeader } from '@/components/ui/app-header';
import { SearchHeader } from '@/components/ui/search-header';
import { SkeletonCard } from '@/components/ui/skeleton-card';
import { Fonts, InlineTarget, Radii, type AtticoPalette } from '@/constants/theme';
import { useFilters } from '@/contexts/filters-context';
import { useIsDesktopWeb } from '@/hooks/use-app-dimensions';
import { useTheme } from '@/contexts/theme-context';
import { useReadableColumn, useResponsive } from '@/hooks/use-responsive';
import {
  useAgentDirectoryQuery,
  useCityTilesQuery,
  usePropertiesByIdsQuery,
  usePropertiesQuery,
} from '@/hooks/use-property-queries';
import { useRecentlyViewed } from '@/hooks/use-recently-viewed';
import { type Property } from '@/data/types';
import { IS_WEB } from '@/constants/web-frame';
import { ERA_CLEARANCE, EraButton } from '@/components/era/era-button';

// Mirrors web's Home.jsx exactly: one query, sorted newest-first (the
// default sort), featured = properties[0], matched = properties.slice(1, 7)
// — NOT a separate "highest price" query, which is what this screen used to
// do before this pass (a real behavioral mismatch vs. the browser).
const HOME_LIMIT = 24;

/** Rows shown before the "see all" button hands over to Explore. */
const NEWEST_VISIBLE = 8;

/** Agencies shown on Home before "see all" opens the directory. */
const AGENTS_VISIBLE = 10;

type ListingType = Property['listing_type'];
// Sale first, then the rentals: the order buyers in this market look in.
const LISTING_TYPE_ORDER: ListingType[] = ['sale', 'rent', 'daily_rent'];

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { recentIds, reload: reloadRecent } = useRecentlyViewed();
  const { setFilter } = useFilters();
  const [newestType, setNewestType] = useState<ListingType | null>(null);

  // react-query cache means Home <-> Property Detail <-> back within the
  // 60s staleTime shows the same list instantly with zero network calls,
  // instead of the full-screen spinner this used to force on every focus.
  const { data: listings = [], isLoading: loading, isError, refetch } = usePropertiesQuery({}, HOME_LIMIT);
  const { data: recentProperties = [] } = usePropertiesByIdsQuery(recentIds.slice(0, 6));
  const cityTiles = useCityTilesQuery();
  const { data: agents = [] } = useAgentDirectoryQuery();
  const { width: screenWidth, height: screenHeight, columns } = useResponsive();
  const snapInterval = getCompactCardSnapInterval(screenWidth);
  // A centred column on an unfolded Fold or a spanned Duo, so the rows and
  // search bar match the capped featured card instead of running edge to edge.
  const readable = useReadableColumn();
  const desktop = useIsDesktopWeb();
  // On a short screen (360x380 Flip cover) a pinned headline + search bar
  // left a ~50px sliver of list; there they scroll away with the content.
  // Native only: the web build is pre-rendered without a screen height, so a
  // height-based layout there would not match the page and fail to hydrate.
  const shortScreen = !IS_WEB && screenHeight < 520;
  // The nav pill floats above content rather than pushing it up, so the
  // scroll has to reserve its full footprint or the last row sits under it.
  const tabBarClearance = useTabBarClearance() + ERA_CLEARANCE;

  // Recently Viewed reads AsyncStorage, not the network — refreshing it on
  // focus is free and needs no cache-staleness tradeoff, unlike `listings`.
  useFocusEffect(
    useCallback(() => {
      reloadRecent();
    }, [reloadRecent]),
  );

  const featured = listings[0] ?? null;
  const matched = listings.slice(1, 7);
  // Everything past the featured card and the carousel. HOME_LIMIT fetches 24;
  // before this only 7 were ever rendered, so 17 rows were fetched, parsed and
  // dropped on every visit — no extra query is needed to fill this section.
  const rest = listings.slice(7);

  // This section used to be titled "Near you", but nothing in it was ever
  // sorted by distance (there is no location permission in the app): it is
  // the newest listings after the carousel, so it now says exactly that.
  // The chips filter it in place by listing type, offering only types that
  // are actually present, each with its count.
  const typeCounts = useMemo(() => {
    const counts = new Map<ListingType, number>();
    for (const p of rest) counts.set(p.listing_type, (counts.get(p.listing_type) ?? 0) + 1);
    return LISTING_TYPE_ORDER.filter((type) => counts.has(type)).map((type) => ({
      type,
      count: counts.get(type) as number,
    }));
  }, [rest]);
  const newest = newestType ? rest.filter((p) => p.listing_type === newestType) : rest;

  // Hands the chosen type over to Explore, so "see all rentals" opens on
  // rentals instead of on everything.
  const openExplore = (listingType: ListingType | null) => {
    setFilter('listingType', listingType, { immediate: true });
    router.push('/(tabs)/explore' as Href);
  };

  const openCity = (city: string) => {
    setFilter('zone', null, { immediate: true });
    setFilter('city', city, { immediate: true });
    router.push('/(tabs)/explore' as Href);
  };

  // Brand lines, not a greeting: the same for every visitor at every hour, so
  // the pre-rendered web page and the browser always agree.
  const searchHeader = <SearchHeader />;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Web's `.app-header` sits above the headline on Home too. */}
        <AppHeader />
        {!shortScreen && <View style={readable}>{searchHeader}</View>}
        <View style={readable}>
          <NotificationInvite />
        </View>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            shortScreen && styles.scrollShort,
            // Desktop website: the sections use the full width (the card
            // grid below); the headline and search stay in the centred column.
            desktop ? styles.desktopScroll : readable,
            { paddingBottom: tabBarClearance },
          ]}
          showsVerticalScrollIndicator={false}>
          {shortScreen && <View style={styles.inlineHeader}>{searchHeader}</View>}
          {loading ? (
            // The grid's own column count, two rows of it, so nothing jumps
            // when the cards arrive (flex: 1 alone put all four on one row).
            <View style={styles.skeletonGrid}>
              {Array.from({ length: columns * 2 }, (_, i) => (
                <View key={i} style={[styles.skeletonCell, { width: `${100 / columns}%` }]}>
                  <SkeletonCard />
                </View>
              ))}
            </View>
          ) : isError && listings.length === 0 ? (
            /* Only when nothing loaded: a failed background refetch (e.g. on
               reconnect) keeps the error flag but also the listings, which
               must stay on screen rather than be swapped for this card. */
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>{t('common.error')}</Text>
              <TouchableOpacity accessibilityRole="button" style={styles.textAction} onPress={() => refetch()} activeOpacity={0.7}>
                <Text style={styles.retryText}>{t('common.retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : listings.length === 0 ? (
            /* Home had no empty state: with zero listings it rendered the
               headline and then nothing at all. Distinct from the error branch
               above, which means the fetch failed rather than genuinely
               returning no homes. Mirrors the web Home. */
            // Nothing listed yet: say so, and offer the next step (post what
            // you are looking for) rather than a dead end.
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>{t('search.empty')}</Text>
              <TouchableOpacity accessibilityRole="button" style={styles.textAction} onPress={() => router.push('/wanted' as Href)} activeOpacity={0.7}>
                <Text style={styles.retryText}>{t('wanted.postCta')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {featured && (
                <>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('home.featured')}</Text>
                  </View>
                  <RiseIn>
                    <FeaturedPropertyCard property={featured} />
                  </RiseIn>
                </>
              )}

              {(cityTiles.isLoading || cityTiles.isError || (cityTiles.data?.length ?? 0) > 0) && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('home.exploreCities')}</Text>
                  </View>
                  <CityRail
                    tiles={cityTiles.data ?? []}
                    loading={cityTiles.isLoading}
                    failed={cityTiles.isError}
                    onRetry={() => void cityTiles.refetch()}
                    onSelect={openCity}
                  />
                </View>
              )}

              {/* Today's lek rates, refreshed daily, with the converter inside. */}
              <View style={styles.section}>
                <DailyRates />
              </View>

              {matched.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('home.matched')}</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => router.push('/(tabs)/explore' as Href)}
                      style={InlineTarget}
                      activeOpacity={0.7}>
                      <Text style={styles.seeAll}>{t('home.seeAll')}</Text>
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.hScroll}
                    decelerationRate="fast"
                    snapToInterval={snapInterval}>
                    {matched.map((item, i) => (
                      <RiseIn key={item.id} index={i}>
                        <PropertyCard property={item} variant="compact" />
                      </RiseIn>
                    ))}
                  </ScrollView>
                </View>
              )}

              {agents.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('home.agencies')}</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`${t('home.agencies')}: ${t('home.seeAll')}`}
                      onPress={() => router.push('/agents' as Href)}
                      style={InlineTarget}
                      activeOpacity={0.7}>
                      <Text style={styles.seeAll}>{t('home.seeAll')}</Text>
                    </TouchableOpacity>
                  </View>
                  <AgentRail agents={agents.slice(0, AGENTS_VISIBLE)} onSelect={(id) => router.push(`/agent/${id}` as Href)} />
                </View>
              )}

              {recentProperties.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('common.recentlyViewed')}</Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.hScroll}
                    decelerationRate="fast"
                    snapToInterval={snapInterval}>
                    {recentProperties.map((item, i) => (
                      <RiseIn key={item.id} index={i}>
                        <PropertyCard property={item} variant="compact" />
                      </RiseIn>
                    ))}
                  </ScrollView>
                </View>
              )}

              {rest.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{t('search.sort.newest')}</Text>
                    <TouchableOpacity accessibilityRole="button" onPress={() => openExplore(newestType)} style={InlineTarget} activeOpacity={0.7}>
                      <Text style={styles.seeAll}>{t('home.seeAll')}</Text>
                    </TouchableOpacity>
                  </View>

                  {typeCounts.length > 1 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chips}>
                      <Chip
                        label={`${t('common.all')} · ${rest.length}`}
                        on={newestType === null}
                        onPress={() => setNewestType(null)}
                      />
                      {typeCounts.map(({ type, count }) => (
                        <Chip
                          key={type}
                          label={`${t(`search.${type}`)} · ${count}`}
                          on={newestType === type}
                          onPress={() => setNewestType(type)}
                        />
                      ))}
                    </ScrollView>
                  )}

                  {desktop ? (
                    // Desktop website: a card grid; full-width rows read
                    // badly at 1,200px.
                    <View style={styles.desktopGrid}>
                      {newest.slice(0, NEWEST_VISIBLE).map((item, i) => (
                        <RiseIn key={item.id} index={i} style={{ width: `${100 / columns}%` }}>
                          <View style={styles.desktopCell}>
                            <PropertyCard property={item} />
                          </View>
                        </RiseIn>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.rows}>
                      {newest.slice(0, NEWEST_VISIBLE).map((item, i) => (
                        <RiseIn key={item.id} index={i}>
                          <PropertyRow property={item} />
                        </RiseIn>
                      ))}
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.moreButton}
                    onPress={() => openExplore(newestType)}
                    activeOpacity={0.8}
                    accessibilityRole="button">
                    <Text style={styles.moreButtonText}>{t('home.seeAll')}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      <EraButton />
    </GradientBackground>
  );
}

const createStyles = (colors: AtticoPalette) => StyleSheet.create({
  desktopGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  desktopCell: { padding: 8 },
  desktopScroll: { paddingHorizontal: 40 },
  container: {
    flex: 1,
  },
  scroll: {
    // The featured block is a bare fragment, not wrapped in `section`
    // (marginTop: 28) like every other section, so the first heading sat
    // directly under the search bar with only SearchHeader's own 4px below it.
    // 24 here + that 4 = the same 28 gap the page uses between every other
    // section, rather than an arbitrary number.
    paddingTop: 24,
    paddingBottom: 24,
  },
  // Short screens: SearchHeader is the scroll's first child, and the same
  // 24 moves below it.
  scrollShort: {
    paddingTop: 0,
  },
  inlineHeader: {
    marginBottom: 24,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
  },
  // Row so the card's flex: 1 fills the cell's width, not its height.
  skeletonCell: {
    flexDirection: 'row',
  },
  chips: {
    paddingHorizontal: 20,
    gap: 8,
    paddingBottom: 14,
  },
  rows: {
    paddingHorizontal: 20,
    gap: 12,
  },
  moreButton: {
    marginHorizontal: 16,
    marginTop: 16,
    minHeight: 48,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreButtonText: {
    fontFamily: Fonts?.sansSemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  errorCard: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: colors.textPrimary,
  },
  // A text-only action with a full 44pt tap row.
  textAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  retryText: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    color: colors.accentText,
  },
  section: {
    marginTop: 28,
  },
  // Title left, eyebrow/link right on one line; when both don't fit (320px,
  // longer languages) the right-hand item moves under the title instead of
  // both squeezing into ragged two-line columns.
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    columnGap: 12,
    rowGap: 2,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  // Matches web's .section-title h2 — serif/500, not bold sans.
  sectionTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    color: colors.textPrimary,
  },
  // Matches web's .section-title a — muted by default, orange only on
  // :hover, which has no touch equivalent, so muted is the practical
  // always-on state here rather than always-orange.
  seeAll: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textSecondary,
  },
  hScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
});
