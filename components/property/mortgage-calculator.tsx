import { memo, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Fonts, type AtticoPalette } from '@/constants/theme';
import { useTheme } from '@/contexts/theme-context';
import { formatPrice } from '@/lib/format';
import { MORTGAGE_DEFAULTS, mortgageEstimate } from '@/src/features/properties/lib/mortgage.js';

type Key = 'price' | 'downPercent' | 'ratePercent' | 'years';

/**
 * Monthly payment estimate, the app's twin of the website's
 * MortgageCalculator (same formula: src/features/properties/lib/mortgage.js).
 * On a sale listing the price is prefilled; on the /mortgage screen it starts
 * empty. Every field is editable and the result updates as you type.
 */
export const MortgageCalculator = memo(function MortgageCalculator({
  price,
  currency = 'EUR',
  showTitle = true,
}: {
  price?: number | null;
  currency?: 'EUR' | 'ALL';
  showTitle?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [f, setF] = useState<Record<Key, string>>(() => ({
    price: price ? String(Math.round(price)) : '',
    downPercent: String(MORTGAGE_DEFAULTS.downPercent),
    ratePercent: String(MORTGAGE_DEFAULTS.ratePercent),
    years: String(MORTGAGE_DEFAULTS.years),
  }));
  // A comma is the decimal mark on many phone keyboards here.
  const e = mortgageEstimate({
    price: f.price,
    downPercent: f.downPercent.replace(',', '.'),
    ratePercent: f.ratePercent.replace(',', '.'),
    years: f.years,
  });
  const money = (n: number) => formatPrice(Math.round(n), i18n.language, currency);

  const field = (key: Key, label: string, decimal = false) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={f[key]}
        onChangeText={(v) => setF((prev) => ({ ...prev, [key]: v.replace(/[^0-9.,]/g, '') }))}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        inputMode={decimal ? 'decimal' : 'numeric'}
        accessibilityLabel={label}
        style={styles.input}
        placeholderTextColor={colors.textSecondary}
        maxLength={12}
      />
    </View>
  );

  return (
    <View style={styles.wrap}>
      {showTitle && <Text style={styles.title} accessibilityRole="header">{t('mortgage.title')}</Text>}
      <View style={styles.grid}>
        {field('price', `${t('mortgage.price')} (${currency === 'ALL' ? 'Lek' : '€'})`)}
        {field('downPercent', t('mortgage.down'), true)}
        {field('ratePercent', t('mortgage.rate'), true)}
        {field('years', t('mortgage.years'))}
      </View>
      <View style={styles.result} accessibilityLiveRegion="polite">
        {e ? (
          <>
            <View style={styles.monthlyRow}>
              <Text style={styles.monthlyLabel}>{t('mortgage.monthly')}</Text>
              <Text style={styles.monthly}>{money(e.monthly)}</Text>
            </View>
            {(
              [
                ['mortgage.loan', e.loan],
                ['mortgage.downPayment', e.downPayment],
                ['mortgage.interest', e.interest],
                ['mortgage.total', e.total],
              ] as const
            ).map(([key, value]) => (
              <View key={key} style={styles.factRow}>
                <Text style={styles.factLabel}>{t(key)}</Text>
                <Text style={styles.factValue}>{money(value)}</Text>
              </View>
            ))}
          </>
        ) : (
          <Text style={styles.factLabel}>{t(f.price.trim() === '' ? 'mortgage.start' : 'mortgage.invalid')}</Text>
        )}
      </View>
      <Text style={styles.note}>{t('mortgage.note')}</Text>
    </View>
  );
});

const createStyles = (colors: AtticoPalette) =>
  StyleSheet.create({
    wrap: { gap: 12, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass },
    title: { fontFamily: Fonts.sansSemiBold, fontSize: 15, color: colors.textPrimary },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    field: { flexGrow: 1, flexBasis: '45%', gap: 4 },
    label: { fontFamily: Fonts.sans, fontSize: 12, color: colors.textSecondary },
    input: {
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.primaryLight,
      fontFamily: Fonts.sansMedium,
      fontSize: 16,
      color: colors.textPrimary,
    },
    result: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: colors.primaryLight },
    monthlyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
    monthlyLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 14, color: colors.textPrimary },
    monthly: { fontFamily: Fonts.sansBold, fontSize: 24, color: colors.accentText, fontVariant: ['tabular-nums'] },
    factRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    factLabel: { fontFamily: Fonts.sans, fontSize: 13, color: colors.textSecondary },
    factValue: { fontFamily: Fonts.sansSemiBold, fontSize: 13, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
    note: { fontFamily: Fonts.sans, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  });
