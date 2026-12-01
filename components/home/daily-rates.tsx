import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip } from '@/components/ui/chip';
import { Fonts, type AtticoPalette } from '@/constants/theme';
import { useTheme } from '@/contexts/theme-context';
import { convertAmount, DISPLAY_CURRENCIES, ratesAsOf, ratesMap } from '@/lib/currency';
import { formatDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';

// The rates change once a day (exchange-rates Edge Function, 06:15 UTC), so
// after an hour the card looks again: when Home comes back into view or the
// app returns to the foreground. That is the "daily update", with no polling.
const FRESH_MS = 60 * 60 * 1000;
const QUOTED = ['EUR', 'USD', 'GBP'] as const;

// Lek is quoted in whole units; the others to the cent.
const money = (amount: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang, { style: 'currency', currency, maximumFractionDigits: currency === 'ALL' ? 0 : 2 }).format(amount);

/**
 * Home's "today's rates" card: euro, dollar and pound in lek at the daily
 * reference rates (public.exchange_rates, the same rates the price display
 * uses), with a converter that opens inside the card. Owner request
 * 2026-12-01: on Home with daily updates, not a screen of its own.
 */
export const DailyRates = memo(function DailyRates() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('EUR');
  const [to, setTo] = useState('ALL');

  const rates = useQuery({
    queryKey: ['exchange-rates-detail'],
    staleTime: FRESH_MS,
    queryFn: async () => {
      const { data, error } = await supabase.from('exchange_rates').select('currency, per_eur, source, updated_at');
      if (error) throw error;
      return { map: ratesMap(data), asOf: ratesAsOf(data) };
    },
  });
  const { refetch, dataUpdatedAt } = rates;
  const refreshIfOld = useCallback(() => {
    if (Date.now() - dataUpdatedAt > FRESH_MS) void refetch();
  }, [dataUpdatedAt, refetch]);
  useFocusEffect(refreshIfOld);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshIfOld();
    });
    return () => sub.remove();
  }, [refreshIfOld]);

  // No rates at all (none stored yet, or the read failed): nothing to show
  // on Home, which is not the place for an error card about exchange rates.
  if (rates.isError || (rates.data && Object.keys(rates.data.map).length === 0)) return null;
  if (rates.isPending) return <View style={styles.skeleton} />;
  const map = rates.data.map;

  const value = amount.trim() === '' ? NaN : Number(amount.replace(',', '.'));
  const result = Number.isFinite(value) && value >= 0 ? convertAmount(value, from, to, map) : null;
  const one = convertAmount(1, from, to, map);

  const picker = (label: string, current: string, pick: (c: string) => void) => (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {DISPLAY_CURRENCIES.map((c) => (
          <Chip key={c} label={c} on={c === current} onPress={() => pick(c)} />
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">{t('exchange.daily')}</Text>
        {rates.data.asOf && <Text style={styles.date}>{formatDate(rates.data.asOf.at, lang)}</Text>}
      </View>

      <View style={styles.quotes}>
        {QUOTED.map((c) => {
          const lek = convertAmount(1, c, 'ALL', map);
          if (lek == null) return null;
          return (
            <View key={c} style={styles.quote} accessible accessibilityLabel={`1 ${c} = ${money(lek, 'ALL', lang)}`}>
              <Text style={styles.quoteCode}>1 {c}</Text>
              <Text style={styles.quoteValue}>{new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(lek)} L</Text>
            </View>
          );
        })}
      </View>

      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        hitSlop={6}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <MaterialIcons name="currency-exchange" size={18} color={colors.accentText} />
        <Text style={styles.toggleText}>{t('exchange.title')}</Text>
        <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={20} color={colors.accentText} />
      </Pressable>

      {open && (
        <View style={styles.converter}>
          <View style={styles.group}>
            <Text style={styles.label}>{t('exchange.amount')}</Text>
            <TextInput
              value={amount}
              onChangeText={(v) => setAmount(v.replace(/[^0-9.,]/g, ''))}
              keyboardType="decimal-pad"
              inputMode="decimal"
              accessibilityLabel={t('exchange.amount')}
              style={styles.input}
              maxLength={15}
            />
          </View>
          {picker(t('exchange.fromLabel'), from, setFrom)}
          <Pressable
            onPress={() => {
              setFrom(to);
              setTo(from);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('exchange.swap')}
            hitSlop={8}
            style={({ pressed }) => [styles.swap, pressed && styles.pressed]}>
            <MaterialIcons name="swap-vert" size={22} color={colors.accentText} />
            <Text style={styles.toggleText}>{t('exchange.swap')}</Text>
          </Pressable>
          {picker(t('exchange.toLabel'), to, setTo)}
          <View style={styles.result} accessibilityLiveRegion="polite">
            {result == null ? (
              <Text style={styles.date}>{Number.isFinite(value) ? t('exchange.failed') : t('exchange.invalid')}</Text>
            ) : (
              <>
                <Text style={styles.date}>{money(value, from, lang)} =</Text>
                <Text style={styles.amount}>≈ {money(result, to, lang)}</Text>
                {one != null && (
                  <Text style={styles.date}>
                    {t('exchange.rate', { from, to, rate: new Intl.NumberFormat(lang, { maximumFractionDigits: 4 }).format(one) })}
                  </Text>
                )}
              </>
            )}
          </View>
        </View>
      )}

      <Text style={styles.note}>
        {rates.data.asOf?.source ? `${t('exchange.note')} (${rates.data.asOf.source})` : t('exchange.note')}
      </Text>
    </View>
  );
});

const createStyles = (colors: AtticoPalette) =>
  StyleSheet.create({
    skeleton: { height: 132, borderRadius: 18, backgroundColor: colors.glass },
    card: { gap: 12, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass },
    head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
    title: { fontFamily: Fonts.sansSemiBold, fontSize: 15, color: colors.textPrimary },
    date: { fontFamily: Fonts.sans, fontSize: 13, color: colors.textSecondary },
    quotes: { flexDirection: 'row', gap: 8 },
    quote: { flex: 1, gap: 2, padding: 10, borderRadius: 12, backgroundColor: colors.primaryLight },
    quoteCode: { fontFamily: Fonts.sans, fontSize: 12, color: colors.textSecondary },
    quoteValue: { fontFamily: Fonts.sansBold, fontSize: 16, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
    toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
    toggleText: { flex: 1, fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.accentText },
    pressed: { opacity: 0.6 },
    converter: { gap: 14 },
    group: { gap: 6 },
    label: { fontFamily: Fonts.sansSemiBold, fontSize: 13, color: colors.textPrimary },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    input: {
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.primaryLight,
      fontFamily: Fonts.sansSemiBold,
      fontSize: 18,
      color: colors.textPrimary,
    },
    swap: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 44 },
    result: { gap: 4, padding: 14, borderRadius: 14, backgroundColor: colors.primaryLight },
    amount: { fontFamily: Fonts.sansBold, fontSize: 24, color: colors.accentText, fontVariant: ['tabular-nums'] },
    note: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  });
