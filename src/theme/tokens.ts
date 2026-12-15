/**
 * XON design tokens — ported 1:1 from the web mockup's `:root` in
 * d:\id-jobstreet\src\styles.css (dark navy · yellow · teal · pixel).
 *
 * Keep names close to the CSS variables so screens can be ported by
 * reading the mockup side by side: `var(--surface-2)` → `colors.surface2`.
 */

export const colors = {
  /** Page background behind everything (body background on web). */
  page: '#0b0f1c',

  bg: '#121829',
  surface: '#1b2338',
  surface2: '#232d47',
  surface3: '#2c3858',
  line: '#2a3450',
  ink: '#eef1fa',
  ink2: '#b4bcd3',
  muted: '#7c87a6',
  placeholder: '#5f6a8a',
  /** Unchecked checkbox / radio / timeline border. */
  control: '#46527a',

  primary: '#ffc531',
  primary600: '#e9ae16',
  primaryInk: '#1a1405',
  primary50: 'rgba(255, 197, 49, 0.12)',
  primary100: 'rgba(255, 197, 49, 0.26)',

  teal: '#2ee6c5',
  tealInk: '#052a23',
  teal50: 'rgba(46, 230, 197, 0.12)',

  success: '#3ddc97',
  successInk: '#062217',
  success50: 'rgba(61, 220, 151, 0.13)',
  warning: '#ff9f43',
  warning50: 'rgba(255, 159, 67, 0.14)',
  danger: '#ff6b6b',
  dangerInk: '#2a0606',
  danger50: 'rgba(255, 107, 107, 0.14)',
  info: '#5aa9ff',
  info50: 'rgba(90, 169, 255, 0.14)',

  bronze: '#d08a4e',
  silver: '#c9d2e3',
  gold: '#ffc531',
  platinum: '#7df9e4',

  white: '#ffffff',

  /** `.sheet-backdrop` */
  backdrop: 'rgba(5, 7, 13, 0.65)',
  /** `.camera` viewfinder and the phone-frame black. */
  black: '#05070d',
  /** `.glass` panels inside heroes. */
  glass: 'rgba(255, 255, 255, 0.05)',
  glassLine: 'rgba(255, 255, 255, 0.08)',
  /** Border of an uploaded-file row (`rgba(61,220,151,.35)`). */
  success300: 'rgba(61, 220, 151, 0.35)',
  /** Text on the white authenticator QR placeholder. */
  qrInk: '#0b1020',
  /** Tinted borders: `.card.outline-teal`, `.card.outline-danger`, `.hero.teal`. */
  teal300: 'rgba(46, 230, 197, 0.3)',
  danger300: 'rgba(255, 107, 107, 0.35)',
  /** Darker stripe of the pixel progress bars. */
  primaryStripe: '#e2a90f',
  tealStripe: '#1fc0a3',
} as const;

/** Text colours used on tinted banners (`.banner.*` in the mockup). */
export const bannerInk = {
  warning: '#ffc48f',
  info: '#a9d0ff',
  success: '#94f0c5',
  primary: '#ffdc85',
  teal: '#93f5e3',
  danger: '#ffb0b0',
} as const;

/** Darker "base" colour under the 3D buttons (`box-shadow: 0 4px 0 …`). */
export const depth = {
  primary: '#a87b06',
  teal: '#13a088',
  success: '#1f9a66',
  danger: '#b84141',
  /** Small buttons and dim map pins use a neutral base. */
  neutral: 'rgba(0, 0, 0, 0.35)',
  pinDim: '#1a2238',
} as const;

export const radius = {
  /** --r-sm */
  sm: 8,
  /** --r */
  md: 14,
  /** --r-lg */
  lg: 18,
  /** Buttons, inputs, tabs container. */
  control: 12,
} as const;

/** `--shadow` from the mockup, as an RN `boxShadow` string. */
export const shadows = {
  card: '0px 10px 30px -12px rgba(0, 0, 0, 0.6)',
  toast: '0px 12px 30px -10px rgba(0, 0, 0, 0.7)',
} as const;

/** Spacing steps that recur in the mockup (`.pad`, `.mt*`, `.stack`). */
export const space = {
  pad: 16,
  stack: 12,
  stackSm: 8,
} as const;

/** Hero / splash background patterns (CSS gradients, supported natively by RN ≥ 0.80). */
export const patterns = {
  /** `.splash` — 20px grid over --bg. */
  splash: {
    backgroundColor: colors.bg,
    backgroundImage:
      'linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px)',
    backgroundSize: '20px 20px, 20px 20px',
  },
  /** `.hero` — 12px grid over a navy diagonal gradient. */
  hero: {
    backgroundColor: '#1d2747',
    backgroundImage:
      'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(140deg, #2a3862 0%, #1d2747 60%, #182039 100%)',
    backgroundSize: '12px 12px, 12px 12px, 100% 100%',
  },
  /** `.hero.success` */
  heroSuccess: {
    backgroundColor: '#10372d',
    backgroundImage: 'linear-gradient(140deg, #134a3a, #10372d 60%, #0e2b25)',
  },
  /** `.onb-art` — 16px grid over --surface. */
  onboarding: {
    backgroundColor: colors.surface,
    backgroundImage:
      'linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px)',
    backgroundSize: '16px 16px, 16px 16px',
  },
  /** Profil screen header — 12px grid over --surface. */
  profileHead: {
    backgroundColor: colors.surface,
    backgroundImage:
      'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
    backgroundSize: '12px 12px, 12px 12px',
  },
} as const;

/** Simulated scenery: `.map`, proof thumbnails, the savings ring gradient. */
export const scene = {
  /** `.map` — streets, parks and a 14px grid over navy. Double-position stops are split for RN. */
  map: {
    backgroundColor: '#19213a',
    backgroundImage: [
      'linear-gradient(90deg, transparent 31%, #2a3555 31%, #2a3555 33.5%, transparent 33.5%)',
      'linear-gradient(90deg, transparent 68%, #2a3555 68%, #2a3555 70%, transparent 70%)',
      'linear-gradient(0deg, transparent 40%, #2a3555 40%, #2a3555 43%, transparent 43%)',
      'linear-gradient(0deg, transparent 76%, #2a3555 76%, #2a3555 78%, transparent 78%)',
      'linear-gradient(35deg, transparent 49%, #263150 49%, #263150 51%, transparent 51%)',
      'radial-gradient(circle at 82% 22%, #1d3b3a 0%, #1d3b3a 14%, transparent 14.5%)',
      'radial-gradient(circle at 14% 82%, #1d3b3a 0%, #1d3b3a 10%, transparent 10.5%)',
      'linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px)',
      'linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px)',
    ].join(', '),
    backgroundSize: '100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 14px 14px, 14px 14px',
  },
  mapLegend: 'rgba(11, 15, 28, 0.8)',
  radiusLine: 'rgba(255, 197, 49, 0.7)',
  radiusFill: 'rgba(255, 197, 49, 0.08)',
  pulse: 'rgba(46, 230, 197, 0.6)',
  /** `.camera .frame` dashed guide, `.stamp` label. */
  frameLine: 'rgba(255, 255, 255, 0.35)',
  stamp: 'rgba(0, 0, 0, 0.6)',
  /** `THUMB_BG` in ui.jsx — placeholder backgrounds of proof photos. */
  thumbs: [
    'linear-gradient(135deg, #3b2f63, #22305a)',
    'linear-gradient(135deg, #1f4a46, #1d2f4f)',
    'linear-gradient(135deg, #5a3a24, #2a2f4f)',
    'linear-gradient(135deg, #4a2342, #23305a)',
  ],
  /** Savings ring gradient on the Target screen. */
  ring: ['#FFC531', '#2EE6C5'] as const,
  /** Confetti piece colours. */
  confetti: ['#FFC531', '#2EE6C5', '#3DDC97', '#FF6B6B', '#5AA9FF'],
  /** `.tier.*` tinted backgrounds. */
  tierBg: {
    bronze: 'rgba(208, 138, 78, 0.12)',
    silver: 'rgba(201, 210, 227, 0.1)',
    gold: 'rgba(255, 197, 49, 0.12)',
    platinum: 'rgba(125, 249, 228, 0.1)',
  },
} as const;

/** `.cta-bar` — fades the screen into --bg behind the bottom buttons. */
export const ctaFade = 'linear-gradient(to top, #121829 72%, rgba(18, 24, 41, 0))';

export type ColorName = keyof typeof colors;

/** Detail Quest: status-bar strip colour over the category-tinted header (`useStatusBar('#1d2440')`). */
export const detailStatusBar = '#1d2440';

/** Kyc screen: the stylised KTP card and the result icon borders. */
export const kycScene = {
  ktpBg: 'linear-gradient(135deg, #4c7bd9, #7fb0ff)',
  ktpInk: '#0b1a3a',
  ktpPhoto: '#9cc0ff',
  okLine: 'rgba(61, 220, 151, 0.4)',
  failLine: 'rgba(255, 107, 107, 0.4)',
} as const;
