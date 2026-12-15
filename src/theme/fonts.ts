/**
 * Fonts: Inter (UI) + Silkscreen (pixel), same as the mockup's Google Fonts link.
 *
 * React Native can't pick a weight from one family name on Android, so every
 * weight is registered as its own family and `fontFamilyFor()` maps
 * (weight, pixel) → family. Never set `fontWeight` together with these
 * families — use the `Txt` component, which does the mapping for you.
 */
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Silkscreen_400Regular } from '@expo-google-fonts/silkscreen/400Regular';
import { Silkscreen_700Bold } from '@expo-google-fonts/silkscreen/700Bold';

export const fontAssets = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Silkscreen_400Regular,
  Silkscreen_700Bold,
};

export type Weight = 400 | 500 | 600 | 700 | 800;

const INTER: Record<Weight, keyof typeof fontAssets> = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
  800: 'Inter_800ExtraBold',
};

export function fontFamilyFor(weight: Weight = 400, pixel = false): string {
  if (pixel) return weight >= 700 ? 'Silkscreen_700Bold' : 'Silkscreen_400Regular';
  return INTER[weight];
}

/** Accepts RN fontWeight values ('700', 'bold', 700…) and snaps to a loaded weight. */
export function toWeight(w: unknown): Weight {
  if (w === 'bold') return 700;
  const n = typeof w === 'number' ? w : parseInt(String(w ?? 400), 10);
  if (!Number.isFinite(n) || n < 450) return 400;
  if (n < 550) return 500;
  if (n < 650) return 600;
  if (n < 750) return 700;
  return 800;
}
