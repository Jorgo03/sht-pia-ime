import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { HeroTypewriter } from '@/components/home/hero-typewriter';
import { Fonts, type AtticoPalette } from '@/constants/theme';
import { useTheme } from '@/contexts/theme-context';

/**
 * Home's header: the brand headline, typed phrase by phrase (HeroTypewriter;
 * the words are in the translation files under home.heroPhrases), in web's
 * screen-headline style (src/styles/globals.css; no kicker above it).
 * No search bar under it (owner request 2026-12-01): search lives in the
 * Explore tab.
 */
export function SearchHeader() {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the phrases change with the language
  const phrases = useMemo(() => t('home.heroPhrases', { returnObjects: true }), [language]);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <View style={styles.headlineWrap}>
        {/* A new language starts cleanly rather than mid-phrase. */}
        <HeroTypewriter
          key={language}
          phrases={phrases}
          language={language}
          textStyle={styles.headline}
          accentStyle={styles.headlineEmphasis}
          cursorColor={colors.accentText}
        />
      </View>

    </View>
  );
}

const createStyles = (colors: AtticoPalette) => StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 4,
  },
  // Matches web's .screen-headline exactly (src/styles/globals.css).
  headlineWrap: {
    marginHorizontal: 20,
  },
  headline: {
    fontFamily: Fonts?.serif,
    fontSize: 30,
    lineHeight: 31.5,
    letterSpacing: -0.75,
    color: colors.textPrimary,
  },
  // The italic family itself rather than a fontStyle override, which made
  // the browser and Android slant the upright file. In Russian this answers
  // with Manrope (Newsreader has no Cyrillic), like the rest of the headline.
  headlineEmphasis: {
    fontFamily: Fonts?.serifItalic,
    color: colors.accentText,
  },
});
