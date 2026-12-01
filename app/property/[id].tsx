import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, Href } from 'expo-router';
import { type ComponentProps, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { SheetCloseButton } from '@/components/ui/sheet-close-button';
import { formatRef } from '@/src/features/properties/lib/searchFilters';

import { ReportSheet } from '@/components/safety/report-sheet';
import { AppHeader } from '@/components/ui/app-header';
import { ActionButton } from '@/components/ui/action-button';
import { PrimaryCTA } from '@/components/ui/buttons';
import { ListingAssistant, type ListingContact } from '@/components/property/listing-assistant';
import { AI_CHAT_ENABLED } from '@/constants/features';
import { LocationPreviewMap } from '@/components/property/location-preview-map';
import { PropertyCard } from '@/components/property/property-card';
import { KeyboardDoneBar } from '@/components/ui/keyboard-done-bar';
import { Fonts, InlineTarget, Radii, Site, type AtticoPalette } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { useFavorites } from '@/contexts/favorites-context';
import { useTheme } from '@/contexts/theme-context';
import { useListingPublisher } from '@/hooks/use-listing-publisher';
import { usePropertiesQuery, usePropertyQuery } from '@/hooks/use-property-queries';
import { addRecentlyViewed } from '@/hooks/use-recently-viewed';
import { useReadableColumn, useResponsive } from '@/hooks/use-responsive';
import { useTranslatedProperty } from '@/hooks/use-translated-property';
import { logActivity } from '@/lib/activity';
import { propertyUrl } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import { isPlayableVideo, ListingVideo } from '@/components/property/listing-video';
import { useCompare } from '@/contexts/compare-context';
import { formatPrice, listingBadgeKey, priceSuffixKey, telUrl, whatsappUrl } from '@/lib/format';
import { IS_WEB, sheetColumn } from '@/constants/web-frame';
import { useAppDimensions, useIsDesktopWeb } from '@/hooks/use-app-dimensions';
import { PageHead } from '@/components/web/page-head';
import { pricePerM2 } from '@/src/features/properties/lib/compare';
import { MortgageCalculator } from '@/components/property/mortgage-calculator';
import { PriceHistory } from '@/components/property/price-history';
import { CARD_CONTAINER_A11Y } from '@/components/property/card-a11y';
import { ViewingTimePicker } from '@/components/viewings/viewing-time-picker';
import { FORM_LIMITS } from '@/src/lib/formLimits';
import { confirmAction, notify } from '@/lib/confirm';
import { viewingRequestErrorKey } from '@/src/features/viewings/lib/viewingErrors';
import { LoadError } from '@/components/ui/load-error';
import { deviceUsesTiranaTime } from '@/src/lib/tiranaTime';
import { useCurrency } from '@/contexts/currency-context';

// Rounds "now + 1h" to the next half hour — same default the web app's
// ViewingRequestSheet uses.
function nextSlot(): Date {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0);
  return d;
}

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  // A phone link on a device that cannot call, WhatsApp not installed, etc.
  const notifyLinkFailed = () => notify(t('errors.generic'));
  const { user } = useAuth();
  const { formatListingPrice } = useCurrency();
  const { isFavorite, toggle } = useFavorites();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  // The page's scroll view and where the message card sits in it, for the
  // bottom bar's "Contact" button when the publisher left no phone.
  const pageScrollRef = useRef<ScrollViewInstance>(null);
  const messageCardY = useRef(0);
  const { height: screenHeight, width: layoutWidth, isTablet } = useResponsive();
  // Two columns only when the right one gets a phone's width: at 600-819
  // (Fold open 673x841) it was ~210-240px, too narrow for the agent row,
  // price and CTA. Below that the content stacks in the readable column.
  const split = isTablet && layoutWidth >= 820;
  const desktopWeb = useIsDesktopWeb();
  const readable = useReadableColumn();
  const favorited = isFavorite(id ?? '');
  const { data: property = null, isLoading: loading, isError: loadFailed, refetch } = usePropertyQuery(id);
  const publisher = useListingPublisher(property);
  const [contactMessage, setContactMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [messageError, setMessageError] = useState(false);
  const [viewingSheetOpen, setViewingSheetOpen] = useState(false);
  const [viewingDate, setViewingDate] = useState<Date>(nextSlot());
  const [viewingNotes, setViewingNotes] = useState('');
  const [requestingViewing, setRequestingViewing] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const heroListRef = useRef<FlatList<string>>(null);
  const lightboxListRef = useRef<FlatList<string>>(null);
  // The photo carousel is as wide as the app (the phone-width column on the
  // web); the full-screen photo viewer is as wide as the window.
  const { width: heroWidth } = useAppDimensions();
  const { width: screenWidth, height: windowHeight } = useWindowDimensions();
  // Folding or unfolding a phone changes the page width under a paged
  // carousel; without this it is left between two photos. Runs on a width
  // change only (the index is read from a ref), so it never fights a swipe.
  const imgIndexRef = useRef(0);
  useEffect(() => {
    imgIndexRef.current = imgIndex;
  }, [imgIndex]);
  useEffect(() => {
    const i = imgIndexRef.current;
    heroListRef.current?.scrollToOffset({ offset: i * heroWidth, animated: false });
    lightboxListRef.current?.scrollToOffset({ offset: i * screenWidth, animated: false });
  }, [heroWidth, screenWidth]);
  // The photo in view, tracked while scrolling: the web build never fires
  // onMomentumScrollEnd, so the index stayed 0 there and a resize jumped
  // back to the first photo. setImgIndex skips a render when it is unchanged.
  const trackPhoto = (pageWidth: number) => (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setImgIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth));
  };
  const { title, description, translating, isTranslated } = useTranslatedProperty(property, i18n.language);

  // Matches PropertyDetail.jsx's mount effect exactly — same two calls, same
  // order, so a mobile visit counts toward the agent's Views stat and shows
  // up in the visitor's Recently Viewed rail. Fires once per property id
  // becoming available, whether that data came from the network or (on a
  // revisit within the cache's staleTime) straight from react-query's cache.
  useEffect(() => {
    if (property?.id) {
      logActivity(property.id, 'view');
      addRecentlyViewed(property.id);
    }
  }, [property?.id]);

  const { data: similarRaw = [] } = usePropertiesQuery(
    { propertyType: property?.property_type ?? null, city: property?.city ?? null },
    8,
    !!property,
  );
  const similar = useMemo(
    () => similarRaw.filter((p) => p.id !== property?.id).slice(0, 4),
    [similarRaw, property?.id],
  );

  // common.signIn, not auth.signIn: the auth namespace has signInTitle /
  // signInWith / signInWithEmail but never a bare signIn, so this button
  // rendered the literal text "auth.signIn" in every language.
  const requireSignIn = () =>
    confirmAction({
      title: t('favourites.loginPrompt'),
      confirmText: t('common.signIn'),
      cancelText: t('common.cancel'),
      onConfirm: () => router.push('/(tabs)/profile' as Href),
    });

  const agentId = property?.agent?.id || property?.agent_id || property?.owner_id || null;
  const isOwnListing = !!user && !!agentId && user.id === agentId;
  const compare = useCompare();
  // Report is never offered on your own listing (owner or agent).
  const canReport = !isOwnListing && !(user && property && user.id === property.owner_id);
  const [reportOpen, setReportOpen] = useState(false);

  // The box shows a suggested message as its placeholder. Sending with
  // nothing typed sends that suggestion: the button used to stay disabled
  // under a box that looked filled in, which read as a broken button.
  const suggestedMessage = t('property.whatsappMessage', { title });
  const messageToSend = contactMessage.trim() || suggestedMessage;

  const handleSendMessage = async () => {
    if (!property) return;
    if (!user) return requireSignIn();
    if (!messageToSend || !agentId || agentId === user.id) return;

    setSendingMessage(true);
    setMessageError(false);
    // Matches the web app's startChat(): find-or-create the conversation,
    // then insert the message — same tables, same shape.
    const findConversation = async () => {
      const { data } = await supabase
        .from('conversations')
        .select('id')
        .eq('property_id', property.id)
        .eq('client_id', user.id)
        .eq('agent_id', agentId)
        .maybeSingle();
      return data?.id as string | undefined;
    };

    try {
      let conversationId = await findConversation();
      if (!conversationId) {
        const { data: created } = await supabase
          .from('conversations')
          .insert({ property_id: property.id, client_id: user.id, agent_id: agentId })
          .select('id')
          .single();
        // A second tap that lost the race hits the unique key: the
        // conversation exists now, so use it.
        conversationId = created?.id ?? (await findConversation());
      }

      // The message itself can still be refused (offline, a block, the
      // server's length check): say so and keep the text, never "sent".
      const { error: sendFailed } = conversationId
        ? await supabase
            .from('messages')
            .insert({ conversation_id: conversationId, sender_id: user.id, body: messageToSend })
        : { error: true };
      if (sendFailed) {
        setMessageError(true);
        return;
      }
      logActivity(property.id, 'message');
      setContactMessage('');
      setMessageSent(true);
      setTimeout(() => setMessageSent(false), 3000);
    } catch {
      setMessageError(true);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleShare = () => {
    if (!property) return;
    // shtepia.ime is not a registered domain, so the old link led nowhere.
    // Android's share sheet ignores `url`, so the link has to ride in `message`
    // there or the recipient gets the title alone.
    const url = propertyUrl(property.id);
    Share.share(Platform.OS === 'ios' ? { message: title, url } : { message: `${title}\n${url}` }).catch(() => {});
  };

  // The number the "Published by" card shows, so the card, Call and WhatsApp
  // can never disagree.
  const contactPhone = publisher.phone?.replace(/\s/g, '') || null;

  const handleCall = () => {
    if (!property || !contactPhone) return;
    logActivity(property.id, 'call');
    Linking.openURL(telUrl(contactPhone)).catch(() => notifyLinkFailed());
  };

  const handleWhatsApp = () => {
    if (!property || !contactPhone) return;
    // What the box holds, or the suggestion when nothing was typed: the same
    // message the in-app chat button sends.
    logActivity(property.id, 'message');
    Linking.openURL(whatsappUrl(contactPhone, messageToSend)).catch(() => notifyLinkFailed());
  };

  const openViewingSheet = () => {
    if (!user) return requireSignIn();
    setViewingDate(nextSlot());
    setViewingNotes('');
    setViewingSheetOpen(true);
  };

  const submitViewingRequest = async () => {
    if (!property || !user) return;
    if (viewingDate.getTime() < Date.now()) {
      notify(t('common.error'), t('viewings.pastDate'));
      return;
    }
    setRequestingViewing(true);
    const { error } = await supabase.from('viewings').insert({
      property_id: property.id,
      client_id: user.id,
      agent_id: agentId === user.id ? null : agentId,
      scheduled_at: viewingDate.toISOString(),
      notes: viewingNotes.trim() || null,
    });
    setRequestingViewing(false);
    if (error) {
      notify(t('common.error'), t(viewingRequestErrorKey(error)));
      return;
    }
    logActivity(property.id, 'meeting');
    setViewingSheetOpen(false);
    notify(t('viewings.requestSuccess'));
  };

  if (loading) {
    // The page's shape while it loads (photo, title, price), with a way back.
    return (
      <View style={styles.container} accessibilityState={{ busy: true }}>
        <SafeAreaView edges={['top']}>
          <AppHeader showControls={false} onBack={() => router.back()} />
        </SafeAreaView>
        <View style={styles.loadingHero} />
        <View style={styles.loadingBody}>
          <View style={[styles.shimmerLine, { width: '40%' }]} />
          <View style={[styles.shimmerLine, { width: '85%', height: 22 }]} />
          <View style={[styles.shimmerLine, { width: '55%' }]} />
          <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
        </View>
      </View>
    );
  }

  if (!property && loadFailed) {
    // Offline, a timeout or a server error: the listing may well exist, so
    // offer a retry rather than calling it unavailable (AUDIT-006).
    return (
      <SafeAreaView style={styles.errorContainer}>
        <LoadError onRetry={() => refetch()} />
      </SafeAreaView>
    );
  }

  if (!property) {
    // Deleted, sold-and-removed, or a stale deep link: explain and offer a way
    // out, since a deep link may have opened this screen with nothing beneath it.
    return (
      <SafeAreaView style={styles.errorContainer}>
        <MaterialIcons name="search-off" size={40} color={colors.textSecondary} />
        <Text style={styles.errorText}>{t('detail.unavailable')}</Text>
        <Text style={styles.errorHint}>{t('detail.unavailableHint')}</Text>
        <View style={styles.errorActions}>
          <ActionButton title={t('common.search')} onPress={() => router.replace('/(tabs)/explore' as Href)} />
          <ActionButton title={t('common.home')} variant="secondary" onPress={() => router.replace('/(tabs)' as Href)} />
        </View>
      </SafeAreaView>
    );
  }

  // On tablet the image sits above a two-column info split rather than
  // dominating the whole screen, so it can afford to be relatively shorter,
  // leaving more room for that content — especially in landscape, where
  // screenHeight is already constrained.
  // Clamped on short screens (360x380 Flip cover, where 42% pinned the hero
  // over most of what was left); unchanged from ~552 tall up.
  // Desktop website: a big gallery, as the website audit asks (288px left a
  // portrait photo as a thin strip).
  const imageHeight = desktopWeb
    ? Math.min(640, Math.max(420, screenHeight * 0.66))
    : Math.min(
        screenHeight * (isTablet ? 0.32 : 0.42),
        Math.max(120, screenHeight - 320),
      );

  const images = property.image_urls?.length ? property.image_urls : [];
  const price = formatListingPrice(property.price, property.currency);
  const suffixKey = priceSuffixKey(property.listing_type);
  const suffix = suffixKey ? t(suffixKey) : '';
  // listingBadgeKey() handles all 3 listing types (sale/rent/daily_rent) —
  // a bare rent-only check silently mislabels daily-rent listings as "For
  // Sale", matching the bug already found and fixed on the property cards.
  const badge = t(listingBadgeKey(property.listing_type));
  // Phones only: the website and the tablet split show the contact card beside the listing.
  const showContactBar = !IS_WEB && !split && !isOwnListing;
  // defaultValue: a type with no translation shows as stored, never as a key.
  const propertyTypeLabel = property.property_type
    ? t(`search.${property.property_type}`, { defaultValue: property.property_type })
    : '';
  const agent = property.agent;
  // A name is not always on file: say what they are rather than show nothing.
  const publisherName = publisher.name ?? t(publisher.kind === 'agent' ? 'auth.agent' : 'detail.owner');
  const publisherInitial = publisherName[0]?.toUpperCase() || '?';
  const openAgent = agent ? () => router.push(`/agent/${agent.id}` as Href) : undefined;
  // Shown in the listing assistant when the listing does not hold the answer:
  // the same phone and actions as the contact section below. Not on your own
  // listing, and not when there is neither a phone nor a profile to open.
  const assistantContact: ListingContact | null =
    isOwnListing || (!contactPhone && !agent?.id)
      ? null
      : {
          name: agent?.full_name || t('auth.agent'),
          agency: agent?.agency_name ?? null,
          canCall: !!contactPhone,
          onCall: handleCall,
          onWhatsApp: handleWhatsApp,
          onProfile: agent?.id ? () => router.push(`/agent/${agent.id}` as Href) : undefined,
        };
  const features = property.features ?? [];
  // Sales only: a monthly or daily rent per m² is not a figure anyone compares.
  // One rule for every screen (src/features/properties/lib/compare.js): sales
  // only; a rental's price per m² means nothing.
  const pricePerSqm = pricePerM2(property);
  // Price, per m², compare and the converted note: under the title on
  // phones, after the message card in the Expo web build.
  const priceBlock = (
    <>
    <View style={styles.priceRow}>
      <View>
        <Text style={styles.priceLabel}>{t('listing.priceLabel')}</Text>
        <Text style={styles.price}>
          {price}
          <Text style={styles.priceSuffix}>{suffix}</Text>
        </Text>
        {pricePerSqm != null && (
          <Text style={styles.pricePerSqm}>
            ≈ {formatListingPrice(pricePerSqm, property.currency).replace(/^≈ /, '')}{t('detail.perSqm')}
          </Text>
        )}
      </View>
      {/* A full list opens the comparison, where one can be taken out. */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={compare.has(property.id) ? t('compare.added') : t('compare.add')}
        accessibilityState={{ selected: compare.has(property.id) }}
        style={[styles.compareBtn, compare.has(property.id) && styles.compareBtnOn]}
        onPress={() => (compare.full && !compare.has(property.id) ? router.push('/compare' as Href) : compare.toggle(property.id))}
        activeOpacity={0.75}>
        <MaterialIcons name={compare.has(property.id) ? 'check' : 'compare-arrows'} size={18} color={colors.accentText} />
        <Text style={styles.compareBtnText}>{compare.has(property.id) ? t('compare.added') : t('compare.add')}</Text>
      </TouchableOpacity>
    </View>
    {price.startsWith('≈') && (
      // A converted price says so, with the lister's own figure.
      <Text style={styles.pricePerSqm}>
        {t('currency.converted', { price: formatPrice(property.price, i18n.language, property.currency) })}
      </Text>
    )}
    </>
  );

  const amenities = [
    // *Count keys: property.beds/baths are the form-field labels and have no
    // plural forms, so a 1-bed listing read "1 beds" here too.
    { id: 'bed', name: `${property.beds ?? 0} ${t('property.bedsCount', { count: property.beds ?? 0 })}`, icon: 'bed' },
    { id: 'bath', name: `${property.baths ?? 0} ${t('property.bathsCount', { count: property.baths ?? 0 })}`, icon: 'bathtub' },
    { id: 'sqft', name: `${property.sqft ?? '-'} ${t('property.sqft')}`, icon: 'square-foot' },
    // The translated type, not the raw database value ('apartment').
    { id: 'type', name: propertyTypeLabel || '—', icon: 'home' },
    ...(property.year_built
      ? [{ id: 'year', name: `${property.year_built}`, icon: 'calendar-today' }]
      : []),
  ];

  // Split into two content groups so tablet can lay them out as columns
  // (per-brief: gallery full-width, info + agent/contact side by side below)
  // while phone renders the exact same JSX in a single stacked column.
  // On a phone it sits with the listing details, above the similar homes, so
  // nobody has to scroll past them to see who published this.
  const publisherCard = (publisher.loading || publisher.name || publisher.phone) ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="person" size={22} color={colors.accent} />
            <Text style={styles.sectionTitle} accessibilityRole="header">{t('detail.publishedBy')}</Text>
          </View>
          {publisher.loading && !publisher.name ? (
            <View style={styles.publisherSkeleton} />
          ) : (
            <TouchableOpacity
              {...CARD_CONTAINER_A11Y}
              style={styles.agentRow}
              activeOpacity={0.8}
              disabled={!openAgent}
              onPress={openAgent}>
              <View style={styles.agentAvatar}>
                <Text style={styles.agentAvatarText}>{publisherInitial}</Text>
              </View>
              <View style={styles.agentInfo}>
                <Text style={styles.agentName} accessibilityRole={openAgent ? 'link' : undefined} onPress={openAgent}>
                  {publisherName}
                </Text>
                {publisher.office ? (
                  <View style={styles.publisherOffice}>
                    <MaterialIcons name="business" size={14} color={colors.accentText} />
                    <Text style={styles.agentRole}>{publisher.office}</Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
          {publisher.phone ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${t('property.call')}, ${publisher.phone}`}
              style={styles.publisherPhone}
              onPress={handleCall}
              activeOpacity={0.7}>
              <MaterialIcons name="phone" size={20} color={colors.accent} />
              <Text style={styles.publisherPhoneText}>{publisher.phone}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
  ) : null;

  const infoContent = (
    <>
      <View style={styles.kickerRow}>
        <View style={styles.kickerDash} />
        <Text style={styles.kicker}>
          {badge.toUpperCase()}
          {propertyTypeLabel ? ` · ${propertyTypeLabel.toUpperCase()}` : ''}
        </Text>
      </View>
      <Text style={styles.name} accessibilityRole="header">{title}</Text>
      <View style={styles.locationRow}>
        <MaterialIcons name="location-on" size={16} color={colors.accent} />
        <Text style={styles.location}>
          {[property.address, property.zone, property.city].filter(Boolean).join(', ')}
        </Text>
      </View>
      {property.ref_code ? (
        <Text style={styles.reference} selectable>
          {t('detail.reference')} {formatRef(property.ref_code)}
        </Text>
      ) : null}

      {/* Phones: the price right under the title and place, where buyers look
          first (it used to come after the description, map and publisher).
          The Expo web build keeps it after the message card. */}
      {!IS_WEB && priceBlock}

      {translating ? (
        <View style={styles.shimmerGroup}>
          <View style={styles.shimmerLine} />
          <View style={styles.shimmerLine} />
          <View style={[styles.shimmerLine, { width: '70%' }]} />
        </View>
      ) : (
        <>
          <Text style={styles.description}>{description}</Text>
          {isTranslated && (
            <View style={styles.translatedBadge}>
              <MaterialIcons name="language" size={12} color={colors.textSecondary} />
              <Text style={styles.translatedBadgeText}>{t('property.autoTranslated')}</Text>
            </View>
          )}
        </>
      )}

      <View style={styles.amenityRow}>
        {amenities.map((a) => (
          <View key={a.id} style={styles.amenityItem}>
            <View style={styles.amenityIcon}>
              <MaterialIcons name={a.icon as ComponentProps<typeof MaterialIcons>['name']} size={22} color={colors.accent} />
            </View>
            <Text style={styles.amenityLabel}>{a.name}</Text>
          </View>
        ))}
      </View>

      {features.length > 0 && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="checklist" size={22} color={colors.accent} />
            <Text style={styles.sectionTitle}>{t('detail.whatsInside')}</Text>
          </View>
          <View style={styles.featuresGrid}>
            {features.map((f) => (
              <View key={f} style={styles.featurePill}>
                <View style={styles.featureDot} />
                <Text style={styles.featurePillText}>{t(`listing.feature.${f}`, f)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {property.latitude != null && property.longitude != null && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="map" size={22} color={colors.accent} />
            <Text style={styles.sectionTitle}>{t('property.location')}</Text>
          </View>
          <View style={styles.mapPreview} pointerEvents="none">
            <LocationPreviewMap latitude={property.latitude} longitude={property.longitude} />
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.openMapsLink}
            onPress={() =>
              Linking.openURL(`https://www.google.com/maps?q=${property.latitude},${property.longitude}`).catch(() => notifyLinkFailed())
            }
            activeOpacity={0.7}>
            <MaterialIcons name="open-in-new" size={14} color={colors.accent} />
            <Text style={styles.openMapsLinkText}>{t('map.openInMaps')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {!split && publisherCard}

      {similar.length > 0 && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="apartment" size={22} color={colors.accent} />
            <Text style={styles.sectionTitle}>{t('property.similar')}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.similarRow}>
            {similar.map((p) => (
              <View key={p.id} style={styles.similarCard}>
                <PropertyCard property={p} />
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Required by the App Store and Google Play for user posts. */}
      {canReport && (
        <TouchableOpacity
          style={styles.reportLink}
          onPress={() => (user ? setReportOpen(true) : requireSignIn())}
          accessibilityRole="button">
          <MaterialIcons name="flag" size={15} color={colors.textSecondary} />
          <Text style={styles.reportLinkText}>{t('safety.reportListing')}</Text>
        </TouchableOpacity>
      )}
    </>
  );

  const agentAndContactContent = (
    <>
      {split && publisherCard}

      {!isOwnListing && (
        <View style={styles.sectionCard} onLayout={(e) => { messageCardY.current = e.nativeEvent.layout.y; }}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="mail" size={22} color={colors.accent} />
            <Text style={styles.sectionTitle}>{t('detail.message')}</Text>
          </View>
          <TextInput
            style={[styles.contactInput, styles.contactMessage]}
            placeholder={suggestedMessage}
            placeholderTextColor={colors.textSecondary}
            value={contactMessage}
            onChangeText={setContactMessage}
            maxLength={FORM_LIMITS.message}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
          {messageSent ? (
            <Text style={styles.sentConfirm}>{t('detail.message')} ✓</Text>
          ) : (
            <ActionButton
              title={sendingMessage ? t('common.loading') : t('detail.chatInApp')}
              onPress={handleSendMessage}
              disabled={sendingMessage}
            />
          )}
          {messageError ? (
            <Text style={styles.sendError} accessibilityLiveRegion="polite">
              {t('messages.sendFailed')}
            </Text>
          ) : null}
          {contactPhone ? (
            <TouchableOpacity accessibilityRole="button" style={styles.whatsappButton} onPress={handleWhatsApp} activeOpacity={0.8}>
              <MaterialIcons name="chat" size={18} color={colors.accent} />
              <Text style={styles.whatsappButtonText}>WhatsApp</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {IS_WEB && priceBlock}

      <PriceHistory propertyId={property.id} />

      {/* Buyers only: a monthly estimate makes no sense for a rental. */}
      {property.listing_type === 'sale' && Number(property.price) > 0 && (
        <MortgageCalculator key={property.id} price={Number(property.price)} currency={property.currency === 'ALL' ? 'ALL' : 'EUR'} />
      )}

      {!isOwnListing && (
        // Web's sticky CTA is `.cta-pill` (globals.css:229) — 54px gradient
        // pill with the cta shadow and a trailing ArrowRight. ActionButton is
        // a flat accent fill at radius 28 and matched neither.
        <PrimaryCTA label={t('detail.scheduleViewing')} onPress={openViewingSheet} />
      )}
    </>
  );

  return (
    <View style={styles.container}>
      <PageHead
        title={property.city ? `${title} - ${property.city}` : title}
        description={(description || '').replace(/\s+/g, ' ').trim().slice(0, 160) || null}
      />
      <View style={[styles.imageContainer, { height: imageHeight }]}>
        {images.length > 0 ? (
          <FlatList
            ref={heroListRef}
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(uri, i) => `${uri}-${i}`}
            onScroll={trackPhoto(heroWidth)}
            scrollEventThrottle={32}
            renderItem={({ item }) => (
              <TouchableOpacity
                accessibilityRole="button" accessibilityLabel={t('listing.images')}
                activeOpacity={0.95}
                onPress={() => setLightboxOpen(true)}
                style={{ width: heroWidth, height: imageHeight }}>
                <Image accessibilityLabel={title} source={{ uri: item }} style={styles.image} contentFit="cover" transition={300} />
              </TouchableOpacity>
            )}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <MaterialIcons name="home" size={48} color="rgba(255,255,255,0.3)" />
          </View>
        )}
        <LinearGradient
          colors={['rgba(0,0,0,0.5)', 'transparent', 'rgba(0,0,0,0.7)']}
          style={styles.imageOverlay}
          pointerEvents="none"
        />
        {/* The shared header, floating over the hero rather than above it —
            this screen's gallery is full-bleed, and boxing it under a solid
            bar would cost the image the top of the screen. Language/theme are
            off: share and save are the contextual actions here, and six
            controls don't fit across a phone. */}
        <SafeAreaView style={styles.imageHeader} edges={['top']}>
          <AppHeader
            floating
            showControls={false}
            onBack={() => router.back()}
            trailing={
              <>
                <TouchableOpacity
                  accessibilityRole="button" accessibilityLabel={t('detail.share')}
                  style={styles.headerButton}
                  hitSlop={4}
                  onPress={handleShare}
                  activeOpacity={0.7}>
                  <MaterialIcons name="share" size={20} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button" accessibilityLabel={t('common.save')}
                  style={styles.headerButton}
                  hitSlop={4}
                  onPress={() => toggle(id ?? '')}
                  activeOpacity={0.7}>
                  <MaterialIcons
                    name={favorited ? 'favorite' : 'favorite-border'}
                    size={24}
                    color={favorited ? colors.accent : '#fff'}
                  />
                </TouchableOpacity>
              </>
            }
          />
        </SafeAreaView>

        {isPlayableVideo(property.video_url) && <ListingVideo uri={property.video_url} />}

        {images.length > 1 && (
          images.length <= 8 ? (
            <View style={styles.dotsRow} pointerEvents="none">
              {images.map((_, i) => (
                <View key={i} style={[styles.dot, i === imgIndex && styles.dotActive]} />
              ))}
            </View>
          ) : (
            // Past ~8 photos individual dots stop being legible — same
            // compact counter the lightbox below already uses.
            <View style={styles.heroCounter} pointerEvents="none">
              <Text style={styles.heroCounterText}>{imgIndex + 1} / {images.length}</Text>
            </View>
          )
        )}
      </View>

      <ScrollView
        ref={pageScrollRef}
        style={styles.content}
        contentContainerStyle={[
          styles.contentInner,
          !split && readable && { paddingHorizontal: 24 + readable.paddingHorizontal },
          // Room for the bottom contact bar, so the last button is never under it.
          showContactBar && { paddingBottom: 104 + CONTACT_BAR_HEIGHT },
        ]}
        // The message box sits mid-page; iOS scrolls it above the keyboard.
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        {split ? (
          <View style={styles.tabletSplit}>
            <View style={styles.tabletColumnLeft}>{infoContent}</View>
            <View style={styles.tabletColumnRight}>{agentAndContactContent}</View>
          </View>
        ) : (
          <>
            {infoContent}
            {agentAndContactContent}
          </>
        )}
      </ScrollView>
      {showContactBar && (
        // Phones: the price and the quickest ways to reach the publisher stay
        // on screen while reading (the full contact card follows the listing).
        <View style={[styles.contactBar, { paddingBottom: 10 + insets.bottom }]}>
          <Text style={styles.contactBarPrice} numberOfLines={1}>
            {price}
            <Text style={styles.priceSuffix}>{suffix}</Text>
          </Text>
          <View style={styles.contactBarActions}>
            {contactPhone ? (
              <>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="WhatsApp"
                  style={styles.contactBarOutline}
                  onPress={handleWhatsApp}
                  activeOpacity={0.8}>
                  <MaterialIcons name="chat" size={18} color={colors.accentText} />
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" style={styles.contactBarPrimary} onPress={handleCall} activeOpacity={0.85}>
                  <MaterialIcons name="phone" size={18} color={Site.onAccent} />
                  <Text style={styles.contactBarPrimaryText}>{t('property.call')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.contactBarPrimary}
                onPress={() => pageScrollRef.current?.scrollTo({ y: Math.max(0, messageCardY.current - 16), animated: true })}
                activeOpacity={0.85}>
                <MaterialIcons name="mail" size={18} color={Site.onAccent} />
                <Text style={styles.contactBarPrimaryText}>{t('detail.message')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
      <KeyboardDoneBar />

      <Modal visible={viewingSheetOpen} transparent animationType="slide" onRequestClose={() => setViewingSheetOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.modalSheet, sheetColumn]}>
            <View style={styles.modalHeader}>
              {/* requestTitle ("Request a") + requestTitleEm ("viewing") — same
                  two-key split as the web sheet's <h2>, joined with a space
                  since RN Text can't apply <em> styling to a partial string
                  the way the web JSX does. */}
              <Text style={styles.modalTitle}>
                {t('viewings.requestTitle')} {t('viewings.requestTitleEm')}
              </Text>
              <SheetCloseButton onPress={() => setViewingSheetOpen(false)} />
            </View>
            {/* Capped and scrolling (edit-profile-sheet's pattern): the ~530px
                picker + notes + CTA pushed the header off the top on 360x380,
                and on any phone once the keyboard opened. */}
            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.modalLabel}>{t('viewings.when')}</Text>
              <ViewingTimePicker value={viewingDate} minimumDate={nextSlot()} onChange={setViewingDate} />
              {!deviceUsesTiranaTime(viewingDate) && (
                <Text style={[styles.modalLabel, { marginTop: 8 }]}>{t('viewings.pickInTiranaTime')}</Text>
              )}
              <TextInput
                style={[styles.contactInput, styles.contactMessage, { marginTop: 12 }]}
                placeholder={t('addSheet.notes')}
                placeholderTextColor={colors.textSecondary}
                value={viewingNotes}
                onChangeText={setViewingNotes}
                maxLength={FORM_LIMITS.viewingNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
              {/* Web's ViewingRequestSheet submit is a `.cta-pill` with no
                  trailing glyph — hence icon={null}. */}
              <PrimaryCTA
                label={requestingViewing ? t('common.loading') : t('viewings.request')}
                icon={null}
                loading={requestingViewing}
                onPress={submitViewingRequest}
                disabled={requestingViewing}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
        <KeyboardDoneBar />
      </Modal>

      <ReportSheet visible={reportOpen} propertyId={property?.id} onClose={() => setReportOpen(false)} />

      <Modal
        visible={lightboxOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxOpen(false)}>
        <View style={styles.lightboxBackdrop}>
          <TouchableOpacity
            accessibilityRole="button" accessibilityLabel={t('common.close')}
            style={[styles.lightboxClose, { top: insets.top + 8 }]}
            onPress={() => setLightboxOpen(false)}
            activeOpacity={0.7}
            hitSlop={8}>
            <MaterialIcons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <FlatList
            ref={lightboxListRef}
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={imgIndex}
            getItemLayout={(_data, i) => ({ length: screenWidth, offset: screenWidth * i, index: i })}
            keyExtractor={(uri, i) => `lightbox-${uri}-${i}`}
            onScroll={trackPhoto(screenWidth)}
            scrollEventThrottle={32}
            renderItem={({ item }) => (
              // A height in pixels: the web build wraps each cell in a row of no
              // height, so without it the page collapses and the photo is not drawn.
              <View style={{ width: screenWidth, height: windowHeight, justifyContent: 'center', alignItems: 'center' }}>
                <Image accessibilityLabel={title} source={{ uri: item }} style={styles.lightboxImage} contentFit="contain" />
              </View>
            )}
          />
          {images.length > 1 && (
            <View style={styles.lightboxCounter} pointerEvents="none">
              <Text style={styles.lightboxCounterText}>{imgIndex + 1} / {images.length}</Text>
            </View>
          )}
        </View>
      </Modal>

      {/* Web gates this on `status === 'active'` too — a paused/draft/sold
          listing shouldn't invite questions the agent isn't fielding. */}
      {AI_CHAT_ENABLED && property.status === 'active' && (
        // Lifted above the bottom contact bar on phones; elsewhere (web,
        // tablet split) it keeps its own position.
        showContactBar ? (
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { bottom: CONTACT_BAR_HEIGHT }]}>
            <ListingAssistant property={property} contact={assistantContact} />
          </View>
        ) : (
          <ListingAssistant property={property} contact={assistantContact} />
        )
      )}
    </View>
  );
}

// The bottom contact bar above the safe area: 10 + 44 + 10.
const CONTACT_BAR_HEIGHT = 64;

const createStyles = (colors: AtticoPalette) => StyleSheet.create({
  contactBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
    paddingHorizontal: 16,
    backgroundColor: colors.primary,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  contactBarPrice: {
    flexShrink: 1,
    fontFamily: Fonts.sansBold,
    fontSize: 18,
    color: colors.accentText,
  },
  contactBarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  contactBarOutline: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactBarPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    backgroundColor: colors.accent,
  },
  contactBarPrimaryText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    color: Site.onAccent,
  },
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  loadingHero: {
    height: 260,
    backgroundColor: colors.primaryLight,
  },
  loadingBody: {
    padding: 24,
    gap: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: colors.primary,
  },
  errorText: {
    fontSize: 18,
    color: colors.textPrimary,
    fontFamily: Fonts.serif,
    textAlign: 'center',
    marginTop: 12,
  },
  errorHint: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: Fonts.sans,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  errorActions: {
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 24,
  },
  imageContainer: {
    // height is computed per-render (imageHeight) so it responds to
    // rotation and differs between phone and tablet proportions.
  },
  image: {
    ...StyleSheet.absoluteFill,
  },
  imageOverlay: {
    ...StyleSheet.absoluteFill,
  },
  imageHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // No side padding here: AppHeader already pads to the 20px gutter, and
    // both together put the chevron and buttons 36px in.
    paddingTop: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: {
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#fff',
  },
  heroCounter: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  heroCounterText: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    color: '#fff',
    fontSize: 12,
    fontFamily: Fonts.sansSemiBold,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
  },
  lightboxClose: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxImage: {
    width: '100%',
    height: '85%',
  },
  lightboxCounter: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  lightboxCounterText: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#fff',
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    backgroundColor: colors.primary,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -28,
  },
  contentInner: {
    padding: 24,
    // Clears the floating "Ask about this property" button (listing-assistant,
    // pinned 16px above the safe area, ~48px tall), which otherwise covered the
    // "Schedule a viewing" button once the page was scrolled to the end.
    paddingBottom: 104,
  },
  // Per the brief's own tablet diagram for this screen: gallery stays
  // full-width above, info + agent/contact split into two columns below.
  // Left carries the longer content (description, amenities), so it gets
  // more width; right is the compact, action-oriented column.
  tabletSplit: {
    flexDirection: 'row',
    gap: 32,
    alignItems: 'flex-start',
  },
  tabletColumnLeft: {
    flex: 3,
  },
  tabletColumnRight: {
    flex: 2,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  kickerDash: {
    width: 14,
    height: 1,
    backgroundColor: colors.accent,
  },
  kicker: {
    fontSize: 12,
    letterSpacing: 1.5,
    color: colors.textSecondary,
    fontFamily: Fonts.sansSemiBold,
  },
  name: {
    fontSize: 26,
    fontFamily: Fonts.sansBold,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 16,
  },
  location: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: colors.textSecondary,
  },
  reference: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.textSecondary,
    marginTop: 4,
  },
  description: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  shimmerGroup: {
    gap: 8,
    marginBottom: 8,
  },
  shimmerLine: {
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.glass,
  },
  translatedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  translatedBadgeText: {
    fontSize: 12,
    fontFamily: Fonts.sansMedium,
    color: colors.textSecondary,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.accent,
  },
  featurePillText: {
    fontSize: 12,
    fontFamily: Fonts.sansMedium,
    color: colors.textPrimary,
  },
  mapPreview: {
    height: 160,
    borderRadius: IS_WEB ? Site.radius.sm : 14,
    overflow: 'hidden',
  },
  openMapsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    ...InlineTarget,
  },
  openMapsLinkText: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    color: colors.accentText,
  },
  // Wraps: four or five labels overran the right edge at 280-320 (and at
  // 360 with large system text).
  amenityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    rowGap: 12,
    columnGap: 8,
    paddingVertical: 16,
  },
  amenityItem: {
    alignItems: 'center',
    gap: 6,
  },
  amenityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amenityLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontFamily: Fonts.sansMedium,
  },

  sectionCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: IS_WEB ? Site.radius.sm : 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: Fonts.sansBold,
    color: colors.textPrimary,
  },
  reportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 4,
  },
  reportLinkText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },

  similarRow: {
    gap: 4,
  },
  similarCard: {
    width: 180,
  },

  agentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  agentAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  agentAvatarText: {
    fontSize: 18,
    fontFamily: Fonts.sansBold,
    color: colors.accentText,
  },
  agentInfo: {
    flex: 1,
    gap: 2,
  },
  agentName: {
    fontSize: 16,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textPrimary,
  },
  agentRole: {
    fontSize: 12,
    color: colors.accentText,
    fontFamily: Fonts.sansMedium,
  },
  publisherOffice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  publisherPhone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  publisherPhoneText: {
    flexShrink: 1,
    fontSize: 16,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textPrimary,
  },
  publisherSkeleton: {
    height: 52,
    borderRadius: Radii.md,
    backgroundColor: colors.glass,
  },

  contactInput: {
    backgroundColor: colors.glass,
    borderRadius: Radii.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contactMessage: {
    height: 100,
    paddingTop: 14,
  },
  sentConfirm: {
    textAlign: 'center',
    color: colors.accentText,
    fontFamily: Fonts.sansSemiBold,
    paddingVertical: 14,
  },
  sendError: {
    textAlign: 'center',
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.error,
    paddingVertical: 4,
  },
  whatsappButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  whatsappButtonText: {
    fontSize: 14,
    fontFamily: Fonts.sansSemiBold,
    color: colors.accentText,
  },

  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.glass,
  },
  compareBtnOn: {
    borderColor: colors.accent,
  },
  compareBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: colors.accentText,
  },
  priceLabel: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  price: {
    fontSize: 28,
    fontFamily: Fonts.sansBold,
    color: colors.accentText,
  },
  priceSuffix: {
    fontSize: 14,
    fontFamily: Fonts.sans,
    color: colors.textSecondary,
  },
  pricePerSqm: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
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
  modalLabel: {
    fontSize: 13,
    fontFamily: Fonts.sansSemiBold,
    color: colors.textSecondary,
  },
});
