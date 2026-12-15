import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, patterns, radius } from '@/theme/tokens';

type Tone = 'primary' | 'teal' | 'success';

const BORDER: Record<Tone, string> = {
  primary: colors.primary100,
  teal: 'rgba(46, 230, 197, 0.35)',
  success: 'rgba(61, 220, 151, 0.4)',
};

/**
 * `.hero` — grid-patterned navy card with the pixel-cluster ornament
 * (the CSS `::after` square + three box-shadow copies) in the top-right.
 */
export function Hero({ tone = 'primary', children, style }: { tone?: Tone; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const dot = tone === 'teal' ? colors.teal : colors.primary;
  const faint = tone === 'teal' ? 'rgba(46, 230, 197, 0.5)' : 'rgba(255, 197, 49, 0.5)';
  const fainter = tone === 'teal' ? 'rgba(46, 230, 197, 0.2)' : 'rgba(255, 197, 49, 0.2)';
  return (
    <View style={[styles.hero, tone === 'success' ? patterns.heroSuccess : patterns.hero, { borderColor: BORDER[tone] }, style]}>
      <View pointerEvents="none" style={styles.ornament}>
        <View style={[styles.px, { right: 0, top: 0, backgroundColor: dot }]} />
        <View style={[styles.px, { right: 14, top: 0, backgroundColor: faint }]} />
        <View style={[styles.px, { right: 0, top: 14, backgroundColor: faint }]} />
        <View style={[styles.px, { right: 14, top: 14, backgroundColor: fainter }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.lg,
    padding: 18,
    overflow: 'hidden',
    borderWidth: 2,
  },
  // CSS: `right: 14px; top: 14px` inside the border, copies offset by 14px left/down.
  ornament: { position: 'absolute', right: 14, top: 14, width: 24, height: 24, opacity: 0.8 },
  px: { position: 'absolute', width: 10, height: 10 },
});
