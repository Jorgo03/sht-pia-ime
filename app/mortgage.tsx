import { useRouter, type Href } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MortgageCalculator } from '@/components/property/mortgage-calculator';
import { AppHeader } from '@/components/ui/app-header';
import { GradientBackground } from '@/components/ui/gradient-background';
import { Fonts, type AtticoPalette } from '@/constants/theme';
import { useTheme } from '@/contexts/theme-context';
import { useReadableColumn } from '@/hooks/use-responsive';

/** The mortgage calculator on its own (Profile menu), twin of the website's /mortgage. */
export default function MortgageScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const readable = useReadableColumn();
  return (
    <GradientBackground>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <AppHeader
          title={t('mortgage.title')}
          titleIsHeading
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))}
        />
        {/* The number fields sit under the keyboard on a small phone without this. */}
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={[styles.content, readable]} keyboardShouldPersistTaps="handled">
            <Text style={styles.lead}>{t('mortgage.lead')}</Text>
            <MortgageCalculator showTitle={false} />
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
  });
