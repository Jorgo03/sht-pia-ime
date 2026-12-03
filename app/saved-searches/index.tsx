import { SignInPrompt } from '@/components/ui/sign-in-prompt';
import { LoadError } from '@/components/ui/load-error';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/ui/app-header';
import { ScreenHero } from '@/components/ui/screen-hero';
import { PrimaryCTA } from '@/components/ui/buttons';
import { GradientBackground } from '@/components/ui/gradient-background';
import { KeyboardDoneBar } from '@/components/ui/keyboard-done-bar';
import { type AtticoPalette, Fonts } from '@/constants/theme';
import { confirmAction } from '@/lib/confirm';
import { useAuth } from '@/contexts/auth-context';
import { useFilters } from '@/contexts/filters-context';
import { useTheme } from '@/contexts/theme-context';
import { supabase } from '@/lib/supabase';
import { formatDate, formatPrice } from '@/lib/format';
import { PropertyFilters } from '@/data/types';
import { countMatches, markSeen, newMatchCount, setEmailAlerts } from '@/src/features/saved-searches/lib/matches';
import { sheetColumn } from '@/constants/web-frame';
import { FORM_LIMITS, inIntRange } from '@/src/lib/formLimits';
import { useReadableColumn } from '@/hooks/use-responsive';
import { SelectField } from '@/components/ui/select-field';
import { useCurrency } from '@/contexts/currency-context';
import { filterCurrency, toEur } from '@/lib/currency';
import LOCATIONS from '@/src/features/properties/data/locations';
import { cityLabel, findCity, orderCities } from '@/src/features/properties/lib/places';

// Canonical city names in the app's order, as in the search filters: the
// wanted home stores the same spelling as properties.city (item 8).
const CITY_NAMES: string[] = orderCities((LOCATIONS as { city: string }[]).map((l) => l.city));
const PROPERTY_TYPES = ['apartment', 'house', 'villa', 'land', 'commercial', 'office', 'garage'] as const;

// Email alerts are offered only once sending is configured (docs/LAUNCH_TASKS.md F13).
const EMAIL_ALERTS = process.env.EXPO_PUBLIC_EMAIL_ALERTS === 'true';

type Tab = 'searches' | 'wanted';
type ListingType = 'sale' | 'rent';

interface SavedSearch {
  id: string;
  name: string;
  // Mirrors src/features/saved-searches/pages/SavedSearches.jsx's
  // filtersToParams: only city + listing_type are ever written today (by
  // AddSheet.jsx's SaveSearchForm), but type/minPrice/maxPrice/beds are
  // read defensively so a saved search stays fully replayable if the web
  // create form grows those fields later.
  filters: {
    zone?: string | null;
    baths?: number | null;
    minArea?: number | null;
    maxArea?: number | null;
    features?: string[] | null;
    city?: string | null;
    listing_type?: ListingType | null;
    type?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    beds?: number | null;
  } | null;
  alerts_enabled: boolean;
  email_alerts?: boolean;
  last_match_count: number | null;
  created_at: string;
}

interface WantedHome {
  id: string;
  city: string;
  listing_type: ListingType;
  max_price: number | null;
  min_bedrooms: number | null;
  notes: string | null;
  status: 'open' | 'closed';
  created_at: string;
}

export default function SavedSearchesScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const { setFilter, reset: resetFilters } = useFilters();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // The window, not the 720px app column this screen is drawn in: the form
  // opens over the whole page, so a wide window gets a centred dialog.
  const { width: windowWidth } = useWindowDimensions();
  const desktopWeb = Platform.OS === 'web' && windowWidth >= 1024;
  // A centred column on an unfolded Fold or a spanned Duo (hooks/use-responsive).
  const readable = useReadableColumn();
  // `?tab=wanted&new=1` (the wanted-homes board's button) opens straight on
  // the new-request form.
  const params = useLocalSearchParams<{ tab?: string; new?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'wanted' ? 'wanted' : 'searches');
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [wanted, setWanted] = useState<WantedHome[]>([]);
  const [loading, setLoading] = useState(true);
  // A failed read: shown with a retry rather than as an empty list.
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [formOpen, setFormOpen] = useState(params.tab === 'wanted' && params.new === '1');
  // Current number of matching listings per saved search (id -> count|null).
  const [matchCounts, setMatchCounts] = useState<Record<string, number | null>>({});

  // New-search form fields
  const [searchName, setSearchName] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [searchType, setSearchType] = useState<ListingType>('sale');

  // New-wanted form fields
  const [wantedCity, setWantedCity] = useState('');
  const [wantedType, setWantedType] = useState<ListingType>('sale');
  const [wantedPropertyType, setWantedPropertyType] = useState('');
  const { currency, rates } = useCurrency();
  const budgetCurrency = filterCurrency(currency, rates);
  const [wantedMaxPrice, setWantedMaxPrice] = useState('');
  const [wantedMinBeds, setWantedMinBeds] = useState('');
  const [wantedNotes, setWantedNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const flashError = () => {
    setActionError(true);
    setTimeout(() => setActionError(false), 3000);
  };

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const [s, w] = await Promise.all([
      supabase.from('saved_searches').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('wanted_homes').select('*').eq('client_id', user.id).order('created_at', { ascending: false }),
    ]);
    if (s.error || w.error) {
      setLoadError(true);
      setLoading(false);
      return;
    }
    setLoadError(false);
    const rows: SavedSearch[] = s.data ?? [];
    setSearches(rows);
    setWanted(w.data ?? []);
    setLoading(false);
    // In-app "alerts": count matches now; the badge compares with last time.
    const counts = await Promise.all(rows.map((r) => (r.alerts_enabled ? countMatches(supabase, r.filters) : null)));
    setMatchCounts(Object.fromEntries(rows.map((r, i) => [r.id, counts[i]])));
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleEmail = async (row: SavedSearch) => {
    const next = !row.email_alerts;
    if (!(await setEmailAlerts(supabase, row.id, next))) return flashError();
    setSearches((prev) => prev.map((s) => (s.id === row.id ? { ...s, email_alerts: next } : s)));
  };

  const toggleAlerts = async (row: SavedSearch) => {
    const next = !row.alerts_enabled;
    const { error } = await supabase.from('saved_searches').update({ alerts_enabled: next }).eq('id', row.id);
    if (error) return flashError();
    setSearches((prev) => prev.map((s) => (s.id === row.id ? { ...s, alerts_enabled: next } : s)));
    // Turning it on starts from what matches now, so the badge never counts
    // listings that were already there.
    if (next) {
      const current = await countMatches(supabase, row.filters);
      if (await markSeen(supabase, row.id, current)) {
        setSearches((prev) => prev.map((s) => (s.id === row.id ? { ...s, last_match_count: current } : s)));
      }
      setMatchCounts((prev) => ({ ...prev, [row.id]: current }));
    }
  };

  const deleteSearch = async (id: string) => {
    const { error } = await supabase.from('saved_searches').delete().eq('id', id);
    if (error) return flashError();
    setSearches((prev) => prev.filter((s) => s.id !== id));
  };

  const askDeleteSearch = (id: string) =>
    confirmAction({
      title: t('saved.confirmDeleteSearch'),
      confirmText: t('saved.delete'),
      cancelText: t('common.cancel'),
      destructive: true,
      onConfirm: () => deleteSearch(id),
    });

  const askDeleteWanted = (id: string) =>
    confirmAction({
      title: t('saved.confirmDeleteWanted'),
      confirmText: t('saved.delete'),
      cancelText: t('common.cancel'),
      destructive: true,
      onConfirm: () => deleteWanted(id),
    });

  const runSearch = (row: SavedSearch) => {
    // Opening a saved search counts as seeing its current matches.
    void markSeen(supabase, row.id, matchCounts[row.id]);
    resetFilters();
    const f = row.filters;
    if (f?.city) setFilter('city', f.city);
    if (f?.listing_type) setFilter('listingType', f.listing_type);
    if (f?.type) setFilter('propertyType', f.type as PropertyFilters['propertyType']);
    if (f?.minPrice) setFilter('minPrice', f.minPrice);
    if (f?.maxPrice) setFilter('maxPrice', f.maxPrice);
    if (f?.beds) setFilter('beds', f.beds);
    if (f?.zone) setFilter('zone', f.zone);
    if (f?.baths) setFilter('baths', f.baths);
    if (f?.minArea) setFilter('minArea', f.minArea);
    if (f?.maxArea) setFilter('maxArea', f.maxArea);
    if (f?.features?.length) setFilter('features', f.features);
    router.push('/(tabs)/explore' as Href);
  };

  const closeWanted = async (row: WantedHome) => {
    const next = row.status === 'open' ? 'closed' : 'open';
    const { error } = await supabase.from('wanted_homes').update({ status: next }).eq('id', row.id);
    if (error) return flashError();
    setWanted((prev) => prev.map((w) => (w.id === row.id ? { ...w, status: next } : w)));
  };

  const deleteWanted = async (id: string) => {
    const { error } = await supabase.from('wanted_homes').delete().eq('id', id);
    if (error) return flashError();
    setWanted((prev) => prev.filter((w) => w.id !== id));
  };

  const submitSearch = async () => {
    if (!searchName.trim() || !user) return;
    setSaving(true);
    const filters = { city: searchCity.trim() || null, listing_type: searchType };
    // Start from what matches today, so only later listings count as new.
    const current = await countMatches(supabase, filters);
    const { error } = await supabase.from('saved_searches').insert({
      user_id: user.id,
      name: searchName.trim(),
      filters,
      alerts_enabled: true,
      last_match_count: current ?? 0,
    });
    setSaving(false);
    if (error) return flashError();
    setSearchName('');
    setSearchCity('');
    setFormOpen(false);
    load();
  };

  const submitWanted = async () => {
    if (!wantedCity.trim() || !user) return;
    // The same ranges the database checks (wanted_homes_*_range).
    // Typed in the chosen currency, stored in euros: the unit matching uses (decision D).
    const maxEur = wantedMaxPrice ? toEur(wantedMaxPrice, currency, rates) : null;
    if ((maxEur != null && !inIntRange(maxEur, 1, FORM_LIMITS.maxPrice)) || !inIntRange(wantedMinBeds, 0, FORM_LIMITS.maxBedrooms)) {
      return flashError();
    }
    setSaving(true);
    const { error } = await supabase.from('wanted_homes').insert({
      client_id: user.id,
      city: wantedCity.trim(),
      listing_type: wantedType,
      property_type: wantedPropertyType || null,
      max_price: maxEur,
      min_bedrooms: wantedMinBeds ? Number(wantedMinBeds) : null,
      notes: wantedNotes.trim() || null,
    });
    setSaving(false);
    if (error) return flashError();
    setWantedCity('');
    setWantedPropertyType('');
    setWantedMaxPrice('');
    setWantedMinBeds('');
    setWantedNotes('');
    setFormOpen(false);
    load();
  };

  // Signed out: ask to sign in, not an empty "nothing yet" screen (website audit).
  if (!user) return authLoading ? null : <SignInPrompt />;
  return (
    <GradientBackground>
      <SafeAreaView style={[styles.container, readable]} edges={['top']}>
        <AppHeader onBack={() => router.back()} />

        {/* Matches web's SavedSearches.jsx screen-kicker/screen-headline hero. */}
        <ScreenHero
          pre={t('saved.headlinePre')}
          em={t('saved.headlineEm')}
        />

        <View style={styles.tabRow}>
          <TouchableOpacity accessibilityRole="button" onPress={() => setTab('searches')} activeOpacity={0.85} style={styles.segmentWrap}>
            {tab === 'searches' ? (
              <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.tab}>
                <Text style={[styles.tabText, styles.tabTextActive]}>
                  {t('saved.tabSearches')} ({searches.length})
                </Text>
              </LinearGradient>
            ) : (
              <View style={styles.tab}>
                <Text style={styles.tabText}>{t('saved.tabSearches')} ({searches.length})</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => setTab('wanted')} activeOpacity={0.85} style={styles.segmentWrap}>
            {tab === 'wanted' ? (
              <LinearGradient colors={[colors.accent, colors.accentEnd]} style={styles.tab}>
                <Text style={[styles.tabText, styles.tabTextActive]}>
                  {t('saved.tabWanted')} ({wanted.length})
                </Text>
              </LinearGradient>
            ) : (
              <View style={styles.tab}>
                <Text style={styles.tabText}>{t('saved.tabWanted')} ({wanted.length})</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Matches web's .pill-btn "+ New Search/Wanted" placed below the
            tabs, not a corner icon button in the header. */}
        <TouchableOpacity accessibilityRole="button" style={styles.addPill} onPress={() => setFormOpen(true)} activeOpacity={0.7}>
          <MaterialIcons name="add" size={14} color={colors.textPrimary} />
          <Text style={styles.addPillText}>
            {tab === 'searches' ? t('saved.newSearch') : t('saved.newWanted')}
          </Text>
        </TouchableOpacity>

        {actionError && <Text style={styles.errorBanner}>{t('errors.updateFailed')}</Text>}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : loadError ? (
          <LoadError
            onRetry={() => {
              setLoading(true);
              load();
            }}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {tab === 'searches' ? (
              searches.length === 0 ? (
                <View style={styles.emptyCard}>
                  <MaterialIcons name="search" size={28} color={colors.accent} />
                  <Text style={styles.emptyTitle}>{t('saved.emptySearches')}</Text>
                  <Text style={styles.emptyHint}>{t('saved.emptySearchesHint')}</Text>
                </View>
              ) : (
                <>
                <Text style={styles.alertsHint}>{EMAIL_ALERTS ? t('saved.emailHint') : t('saved.alertsHint')}</Text>
                {searches.map((s) => (
                  <View key={s.id} style={styles.card}>
                    <View style={styles.cardHead}>
                      <Text style={styles.cardTitle}>{s.name}</Text>
                      <Text style={styles.cardDate}>{formatDate(s.created_at, i18n.language)}</Text>
                    </View>
                    <View style={styles.cardMetaRow}>
                      {s.filters?.city ? (
                        <Text style={styles.cardMeta}>
                          <MaterialIcons name="location-on" size={12} /> {s.filters.city}
                        </Text>
                      ) : null}
                      {s.filters?.listing_type ? (
                        <Text style={styles.cardMeta}>{t(`listing.type.${s.filters.listing_type}`, s.filters.listing_type)}</Text>
                      ) : null}
                    </View>
                    {s.alerts_enabled && newMatchCount(matchCounts[s.id], s.last_match_count) > 0 ? (
                      <Text style={styles.newBadge} accessibilityLiveRegion="polite">
                        {t('saved.newMatches', { n: newMatchCount(matchCounts[s.id], s.last_match_count) })}
                      </Text>
                    ) : null}
                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.actionButton}
                        onPress={() => runSearch(s)}
                        activeOpacity={0.7}
                        accessibilityLabel={t('saved.run')}>
                        <MaterialIcons name="play-arrow" size={14} color={colors.textPrimary} />
                        <Text style={styles.actionButtonText}>{t('saved.run')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.iconButton}
                        onPress={() => toggleAlerts(s)}
                        activeOpacity={0.7}
                        accessibilityLabel={s.alerts_enabled ? t('saved.alertsOff') : t('saved.alertsOn')}>
                        <MaterialIcons
                          name={s.alerts_enabled ? 'notifications' : 'notifications-off'}
                          size={20}
                          color={colors.textPrimary}
                        />
                      </TouchableOpacity>
                      {EMAIL_ALERTS ? (
                        <TouchableOpacity
                          style={styles.iconButton}
                          onPress={() => toggleEmail(s)}
                          activeOpacity={0.7}
                          accessibilityRole="switch"
                          accessibilityState={{ checked: Boolean(s.email_alerts) }}
                          accessibilityLabel={s.email_alerts ? t('saved.emailOff') : t('saved.emailOn')}>
                          <MaterialIcons
                            name={s.email_alerts ? 'mark-email-read' : 'unsubscribe'}
                            size={20}
                            color={colors.textPrimary}
                          />
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.iconButton}
                        onPress={() => askDeleteSearch(s.id)}
                        activeOpacity={0.7}
                        accessibilityLabel={t('saved.delete')}>
                        <MaterialIcons name="delete-outline" size={20} color="#e74c3c" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
                </>
              )
            ) : wanted.length === 0 ? (
              <View style={styles.emptyCard}>
                <MaterialIcons name="favorite-border" size={28} color={colors.accent} />
                <Text style={styles.emptyTitle}>{t('saved.emptyWanted')}</Text>
                <Text style={styles.emptyHint}>{t('saved.emptyWantedHint')}</Text>
              </View>
            ) : (
              wanted.map((w) => {
                const statusColor = w.status === 'open' ? colors.statusActive : colors.statusDraft;
                return (
                  <View key={w.id} style={styles.card}>
                    <View style={styles.cardHead}>
                      <Text style={styles.cardTitle}>
                        {w.city} · {t(`listing.type.${w.listing_type}`, w.listing_type)}
                      </Text>
                      <View style={[styles.statusPill, { backgroundColor: `${statusColor}33` }]}>
                        <Text style={[styles.statusPillText, { color: statusColor }]}>
                          {t(`saved.wantedStatus.${w.status}`, w.status)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.cardMetaRow}>
                      {w.max_price ? (
                        <Text style={styles.cardMeta}>
                          {t('addSheet.maxPrice')}: {formatPrice(w.max_price, i18n.language)}
                        </Text>
                      ) : null}
                      {w.min_bedrooms ? (
                        <Text style={styles.cardMeta}>
                          {t('addSheet.minBedrooms')}: {w.min_bedrooms}
                        </Text>
                      ) : null}
                    </View>
                    {w.notes ? <Text style={styles.cardMeta}>{w.notes}</Text> : null}
                    <View style={styles.cardActions}>
                      <TouchableOpacity accessibilityRole="button" style={styles.actionButton} onPress={() => closeWanted(w)} activeOpacity={0.7}>
                        <Text style={styles.actionButtonText}>
                          {w.status === 'open' ? t('saved.markClosed') : t('saved.markOpen')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.iconButton}
                        onPress={() => askDeleteWanted(w.id)}
                        activeOpacity={0.7}
                        accessibilityLabel={t('saved.delete')}>
                        <MaterialIcons name="delete-outline" size={20} color="#e74c3c" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        )}
      </SafeAreaView>

      <Modal visible={formOpen} transparent animationType={desktopWeb ? 'fade' : 'slide'} onRequestClose={() => setFormOpen(false)}>
        <KeyboardAvoidingView
          style={[styles.modalBackdrop, desktopWeb && styles.modalBackdropCentered]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* Desktop website: a centred dialog, not a phone sheet from the bottom. */}
          <View style={[styles.modalSheet, sheetColumn, desktopWeb && styles.modalDialog]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {tab === 'searches' ? t('saved.newSearch') : t('saved.newWanted')}
              </Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setFormOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            {/* Capped and scrolling (edit-profile-sheet's pattern): the
                wanted form (4 inputs, toggles, CTA) pushed its header off the
                top on 360x380, and on any phone once the keyboard opened. */}
            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              {tab === 'searches' ? (
                <>
                  <TextInput
                    style={styles.input}
                    placeholder={t('addSheet.searchName')}
                    placeholderTextColor={colors.textSecondary}
                    value={searchName}
                    maxLength={FORM_LIMITS.savedSearchName}
                    onChangeText={setSearchName}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder={t('listing.city')}
                    placeholderTextColor={colors.textSecondary}
                    value={searchCity}
                    maxLength={FORM_LIMITS.city}
                    onChangeText={setSearchCity}
                  />
                  <View style={styles.toggleRow}>
                    {(['sale', 'rent'] as const).map((typ) => (
                      <TouchableOpacity
                        accessibilityRole="button"
                        key={typ}
                        style={[styles.toggle, searchType === typ && styles.toggleActive]}
                        onPress={() => setSearchType(typ)}
                        activeOpacity={0.7}>
                        <Text style={[styles.toggleText, searchType === typ && styles.toggleTextActive]}>
                          {typ === 'sale' ? t('search.sale') : t('search.rent')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {/* Web's AddSheet submits are `.cta-pill`, no trailing glyph. */}
                  <PrimaryCTA
                    label={saving ? t('common.loading') : t('common.save')}
                    icon={null}
                    loading={saving}
                    onPress={submitSearch}
                    disabled={saving || !searchName.trim()}
                  />
                </>
              ) : (
                <>
                  <SelectField
                    variant="form"
                    value={wantedCity}
                    placeholder={t('listing.city')}
                    accessibilityLabel={t('listing.city')}
                    options={CITY_NAMES.map((city) => ({ value: city, label: cityLabel(city), keys: findCity(city)?.keys ?? [] }))}
                    searchable
                    onChange={setWantedCity}
                  />
                  <SelectField
                    variant="form"
                    icon="home-work"
                    value={wantedPropertyType}
                    placeholder={t('search.anyType')}
                    accessibilityLabel={t('search.propertyType')}
                    options={[
                      { value: '', label: t('search.anyType') },
                      ...PROPERTY_TYPES.map((type) => ({ value: type, label: t(`search.${type}`) })),
                    ]}
                    onChange={setWantedPropertyType}
                  />
                  <View style={styles.toggleRow}>
                    {(['sale', 'rent'] as const).map((typ) => (
                      <TouchableOpacity
                        accessibilityRole="button"
                        key={typ}
                        style={[styles.toggle, wantedType === typ && styles.toggleActive]}
                        onPress={() => setWantedType(typ)}
                        activeOpacity={0.7}>
                        <Text style={[styles.toggleText, wantedType === typ && styles.toggleTextActive]}>
                          {typ === 'sale' ? t('search.sale') : t('search.rent')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.rowInputs}>
                    <TextInput
                      style={[styles.input, styles.rowInput]}
                      placeholder={`${t('addSheet.maxPrice')} (${budgetCurrency === 'EUR' ? '€' : budgetCurrency})`}
                      placeholderTextColor={colors.textSecondary}
                      value={wantedMaxPrice}
                      onChangeText={setWantedMaxPrice}
                      keyboardType="numeric"
                    />
                    <TextInput
                      style={[styles.input, styles.rowInput]}
                      placeholder={t('addSheet.minBedrooms')}
                      placeholderTextColor={colors.textSecondary}
                      value={wantedMinBeds}
                      onChangeText={setWantedMinBeds}
                      keyboardType="numeric"
                    />
                  </View>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder={t('addSheet.notes')}
                    placeholderTextColor={colors.textSecondary}
                    value={wantedNotes}
                    maxLength={FORM_LIMITS.wantedNotes}
                    onChangeText={setWantedNotes}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                  <PrimaryCTA
                    label={saving ? t('common.loading') : t('common.save')}
                    icon={null}
                    loading={saving}
                    onPress={submitWanted}
                    disabled={saving || !wantedCity.trim()}
                  />
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
        <KeyboardDoneBar />
      </Modal>
    </GradientBackground>
  );
}

const createStyles = (colors: AtticoPalette) => StyleSheet.create({
  container: {
    flex: 1,
  },
  // Matches web's .segment-control / .segment — bordered track, gradient
  // fill on the active tab (not a flat accent fill).
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: colors.primaryLight,
    borderRadius: 14,
    padding: 4,
    gap: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentWrap: {
    flex: 1,
  },
  tab: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: '#fff',
  },
  // Matches web's .pill-btn "+ New Search/Wanted" trigger below the tabs.
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginHorizontal: 20,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addPillText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textPrimary,
  },
  errorBanner: {
    textAlign: 'center',
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.error,
    paddingVertical: 4,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textPrimary,
  },
  emptyHint: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  alertsHint: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  newBadge: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontFamily: Fonts.sansSemiBold,
    color: '#fff',
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textPrimary,
  },
  cardDate: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.textSecondary,
  },
  statusPill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusPillText: {
    fontSize: 12,
    fontFamily: Fonts.sansBold,
  },
  cardMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cardMeta: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.textSecondary,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  // Matches web's .pill-btn — transparent, pill radius, not a filled glass
  // chip.
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionButtonText: {
    fontSize: 12,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textPrimary,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalBackdropCentered: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalDialog: { maxWidth: 560, borderRadius: 24, paddingBottom: 24 },
  modalSheet: {
    backgroundColor: colors.primaryLight,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
    gap: 12,
    maxHeight: '90%',
  },
  modalBody: {
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: Fonts.sansBold,
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: Fonts.sans,
    fontSize: 15,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textArea: {
    height: 90,
    paddingTop: 14,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  rowInput: {
    flex: 1,
    minWidth: 0,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggle: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  toggleText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textSecondary,
  },
  toggleTextActive: {
    color: '#fff',
  },
});
