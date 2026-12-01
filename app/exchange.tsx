import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ui/app-header';
import { Chip } from '@/components/ui/chip';
import { GradientBackground } from '@/components/ui/gradient-background';
import { LoadError } from '@/components/ui/load-error';
import { Fonts, type AtticoPalette } from '@/constants/theme';
import { useTheme } from '@/contexts/theme-context';
import { useReadableColumn } from '@/hooks/use-responsive';
import { convertAmount, DISPLAY_CURRENCIES, ratesAsOf, ratesMap } from '@/lib/currency';
import { formatDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';

// Lek is quoted in whole units; the others to the cent.
const money = (amount: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang, { style: 'currency', currency, maximumFractionDigits: currency === 'ALL' ? 0 : 2 }).format(amount);

/**
 * Currency converter (Profile menu), twin of the website's /exchange: lek,
 * euro, dollar and pound at the daily reference rates in public.exchange_rates,
 * the same rates the price display uses. Not a bank rate, and it says so.
 */
export default function ExchangeScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const readable = useReadableColumn();
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('EUR');
  const [to, setTo] = useState('ALL');

  const rates = useQuery({
    queryKey: ['exchange-rates-detail'],
    staleTime: 6 * 3600e3,
    queryFn: async () => {
      const { data, error } = await supabase.from('exchange_rates').select('currency, per_eur, source, updated_at');
      if (error) throw error;
      return { map: ratesMap(data), asOf: ratesAsOf(data) };
    },
  });

  const value = amount.trim() === '' ? NaN : Number(amount.replace(',', '.'));
  const result = rates.data && Number.isFinite(value) && value >= 0 ? convertAmount(value, from, to, rates.data.map) : null;
  const one = rates.data ? convertAmount(1, from, to, rates.data.map) : null;

  const picker = (label: string, current: string, pick: (c: string) => void) => (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {DISPLAY_CURRENCIES.map((c) => (
          <Chip key={c} label={c} on={c === current} onPress={() => pick(c)} />
        ))}
      </View>
      <Text style={styles.hint}>{t(`exchange.names.${current}`)}</Text>
    </View>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <AppHeader
          title={t('exchange.title')}
          titleIsHeading
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))}
        />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={[styles.content, readable]} keyboardShouldPersistTaps="handled">
            <Text style={styles.lead}>{t('exchange.lead')}</Text>
            <View style={styles.card}>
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
                <Text style={styles.swapText}>{t('exchange.swap')}</Text>
              </Pressable>
              {picker(t('exchange.toLabel'), to, setTo)}

              {rates.isError ? (
                <LoadError message={t('exchange.failed')} onRetry={() => void rates.refetch()} />
              ) : (
                <View style={styles.result} accessibilityLiveRegion="polite">
                  {rates.isPending ? (
                    <Text style={styles.hint}>{t('common.loading')}</Text>
                  ) : result == null ? (
                    <Text style={styles.hint}>{Number.isFinite(value) ? t('exchange.failed') : t('exchange.invalid')}</Text>
                  ) : (
                    <>
                      <Text style={styles.from}>{money(value, from, lang)} =</Text>
                      <Text style={styles.amount}>≈ {money(result, to, lang)}</Text>
                      {one != null && (
                        <Text style={styles.hint}>
                          {t('exchange.rate', { from, to, rate: new Intl.NumberFormat(lang, { maximumFractionDigits: 4 }).format(one) })}
                        </Text>
                      )}
                    </>
                  )}
                </View>
              )}
              {rates.data?.asOf && (
                <Text style={styles.note}>
                  {t('exchange.updated', { date: formatDate(rates.data.asOf.at, lang), source: rates.data.asOf.source ?? '—' })}
                </Text>
              )}
              <Text style={styles.note}>{t('exchange.note')}</Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const createStyles = (colors: AtticoPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    content: { gap: 16, padding: 20, paddingBottom: 48 },
    lead: { fontFamily: Fonts.sans, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
    card: { gap: 16, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass },
    group: { gap: 6 },
    label: { fontFamily: Fonts.sansSemiBold, fontSize: 13, color: colors.textPrimary },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    hint: { fontFamily: Fonts.sans, fontSize: 13, color: colors.textSecondary },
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
    swapText: { fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.accentText },
    pressed: { opacity: 0.6 },
    result: { gap: 4, padding: 14, borderRadius: 14, backgroundColor: colors.primaryLight },
    from: { fontFamily: Fonts.sansMedium, fontSize: 14, color: colors.textSecondary },
    amount: { fontFamily: Fonts.sansBold, fontSize: 26, color: colors.accentText, fontVariant: ['tabular-nums'] },
    note: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  });
