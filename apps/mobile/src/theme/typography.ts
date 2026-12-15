/**
 * Type scale from styles.css. Letter-spacing in the mockup is in `em`;
 * RN needs absolute points, so `ls` here stays in em and `Txt` converts it.
 */
import type { Weight } from './fonts';

export type TypeVariant = {
  size: number;
  weight: Weight;
  pixel?: boolean;
  /** letter-spacing in em */
  ls?: number;
  /** line-height as a multiple of size */
  lh?: number;
};

export const type = {
  /** body default (browser 16px) */
  body: { size: 16, weight: 400 },
  /** `.h1` — pixel display title */
  h1: { size: 23, weight: 700, pixel: true, ls: 0.01, lh: 1.15 },
  /** `.h2` */
  h2: { size: 19, weight: 800, ls: -0.01 },
  /** `.h3` */
  h3: { size: 16, weight: 700 },
  /** `.section-head h2` */
  section: { size: 16, weight: 800 },
  /** `.topbar h1` */
  topbar: { size: 17, weight: 700 },
  /** `.small` */
  small: { size: 12.5, weight: 400 },
  /** `.xs` */
  xs: { size: 11.5, weight: 400 },
  /** `.px` — pixel accent text */
  px: { size: 16, weight: 400, pixel: true, ls: 0.02 },
  /** `.logo` */
  logo: { size: 28, weight: 700, pixel: true, ls: 0.06, lh: 1 },
} satisfies Record<string, TypeVariant>;

export type TypeName = keyof typeof type;
