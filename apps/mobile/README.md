# XON — mobile app (React Native + Expo)

Native port of the XON web mockup (`d:\id-jobstreet`, live at
https://moonchateau.github.io/xon-mockup/). Roles: **Player** and **Brand**.
Admin XON becomes a separate web project. Admin decisions are simulated from a hidden dev menu.

Stack: Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router (`src/app`) ·
lucide-react-native · Inter + Silkscreen (`@expo-google-fonts`).

## Run it on your phone (Expo Go, Windows)

1. Install **Expo Go** on the phone (Play Store / App Store) and update it to the latest version.
   This project uses SDK 58, and Expo Go only runs the current SDK.
2. Put the phone and the PC on the **same Wi-Fi**.
3. In this folder:
   ```bash
   npm install      # first time only
   npm start        # = npx expo start
   ```
   The first time, Windows Firewall asks about Node.js. Allow it on **private networks**.
4. Scan the QR code in the terminal:
   - **Android**: open Expo Go → *Scan QR code*.
   - **iPhone**: open the normal Camera app → tap the "Open in Expo Go" banner.
5. The app reloads on every save. Shake the phone for the Expo menu (reload, inspector).

### Hidden dev menu

The mockup's desktop "Panel Demo" is a hidden screen in the app. To open it:

- **hold two fingers** on the screen for about a second, on any screen; or
- **long-press the XON logo** on the splash, onboarding or role-choice screen; or
- on the web build, go to `/dev`.

From there you can switch between the Player and Brand demo accounts, log out, start again
from the splash (`⟲ Ke awal`), reset all data, or go back to the demo accounts after
registering new ones. **Simulasi Admin XON** makes the decisions the Admin XON web app will
make later: approve or reject KYB and KYC applications, review a brand's first quest, act on
reported quests, settle disputes, handle fraud flags and appeals, and run the 48-hour
auto-approve. **GPS & kamera** switches between the phone's real GPS and camera (*Asli*) and the
mockup's fakes (*Simulasi*, see below). It also links to the developer pages (data inspector,
component kit, theme).

### Real GPS and camera

On a phone the app uses the real GPS (expo-location) and camera (expo-camera); both work in
Expo Go. The first time a quest needs them, Android/iOS asks for permission.

- **GPS** (*Deteksi lokasi saya* on a quest): one high-accuracy fix. A fake-GPS app is
  detected (Android reports a mock provider) and the proof is refused. The sample quests don't
  have real coordinates yet, so the distance to the quest is still the mockup's 38 m; add
  `coords: { lat, lng }` to a quest and the real distance against its radius is used.
- **Camera**: proof photos and videos, the KTP photo and the KYC selfie come from a live preview
  (no gallery, as in the mockup). Proof photos are stamped with the time and the GPS fix.
- **KYC verification** (KTP reading, NIK check, liveness score, bank account name) stays
  simulated until a KYC provider is chosen.

*Simulasi* mode (dev menu → GPS & kamera) brings back the mockup's fakes: handy for testing
away from a quest location. The web build always starts in *Simulasi*, which keeps the
screenshot comparison exact.

### Using the real server

The app starts on sample data stored on the phone. To run it on the backend instead:

1. Set up the API once (see [`apps/api/README.md`](../api/README.md)), then start it from the repo root: `npm run api`.
2. Phone and PC on the same Wi-Fi. If Windows Firewall asks about Node.js, allow it on private networks.
3. In the app: dev menu → **Sumber data** → **Server**. The address of your PC is filled in already; tap *Sambungkan*.
4. Log in. The SMS isn't really sent: the code is shown on the screen. The demo brand is `ops@kopisenja.id`,
   password `rahasia123`, code `000000`.

*Contoh* in the same place goes back to the sample data, which is kept as you left it. Two phones on the same server
see each other's changes within 15 seconds. The tunnel (below) only carries the app, not the API.

Role switching and the admin simulator keep working, but only on a development server (`npm run api`); any other server
refuses them. Photos and videos stay on the phone for now, so the brand sees placeholders.

If the phone can't connect (guest Wi-Fi, office network, VPN, firewall), use a tunnel instead:
`npm run start:tunnel`. It's slower but works across networks.

No Apple/Google developer account is needed for Expo Go. You only need one later for
store builds (`eas build`).

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Dev server + QR code for Expo Go |
| `npm run start:tunnel` | Same, reachable from any network |
| `npm run web` | Run in the browser (used for screenshot comparison) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run compare` | Screenshot the mockup and the app side by side (see below) |
| `node scripts/compare/diff.mjs [names]` | Pixel diff of the last comparison: % differing and the y-ranges where they disagree |
| `node scripts/compare/crop.mjs <name> <y0> <y1>` | Side-by-side crop of one region, for a closer look |
| `npm run e2e` | Two phones (browser windows), a player and a brand, going through a quest on a real API. How to start it: top of `scripts/e2e/run.mjs` |
| `npm run icons` | Re-render app icons / splash from the mockup's pixel logo |
| `npm run parity` | Run the mockup's original JS and the port side by side and diff every result (`-- --self-test` plants bugs to prove it catches them) |

## Comparing against the mockup

`scripts/compare/shoot.mjs` opens the mockup and the app (Expo web) at the same
390×844 phone viewport in your installed Chrome. It writes `scripts/compare/out/<screen>.png`
with the mockup on the left and the app on the right.

```bash
npx expo start --web          # terminal 1
npm run compare               # terminal 2 — or: npm run compare -- splash theme
node scripts/compare/diff.mjs # where do they still differ?
```

The `kit-*` screens compare the component kit: `scripts/compare/kit/mockup.jsx` renders
sample content with the mockup's **own** components (bundled read-only from
`d:\id-jobstreet`), and `/dev/kit?p=<page>` renders the same content with the native kit.

Screens behind a flow (OTP step, registration steps, success) use `act`: a function that taps
and types through both apps by visible text and placeholders before the shot (see `brandSteps`).
`login: 'player'` (or `'brand'`) signs in through the login screen first, on fresh seed data, so
signed-in screens start from the same demo account in both apps.

The script also reports every console error from the app and exits with code 1. That
matters most for "Unexpected text node": text outside a `<Txt>` only warns on the web
but crashes Android ("Text strings must be rendered within a <Text> component").

Add each newly ported screen to `SCREENS` in that file. Expo web stands in for the device:
layout, colours and fonts match Expo Go, but always check on the phone too.

## Project layout

Domain code shared with the API lives in `packages/shared` (`@xon/shared`) at the repo root: `types` (data
model), `mock` (seed data, 1:1 from mock.js), `format` (id-ID formatting, 1:1 from format.js), `reducer`
(1:1 from AppStore.jsx), `actions`, `selectors` and `api` (the `XonApi` contract).

```
src/
  app/                 routes (Expo Router), see "Routes" below
  navigation/          HOME_OF / resetTo / showSuccess, role Guard, Android back for multi-step screens
  store/               store.ts, persist.ts (AsyncStorage), AppStore.tsx (provider + hooks),
                       backend.ts (sample data or server, behind one interface);
                       the reducer and selectors live in @xon/shared (see above)
  services/            api/ (local XonApi impl; the XonApi, AdminSimulator and DemoControls
                       types are in @xon/shared/api),
                       location (real + simulated), camera, identity (KYC), brandVerification,
                       autoCheck (simulated), deviceMode (real vs simulated GPS/camera),
                       dataSource (sample data or server), net (fetch with a time limit),
                       sessionStorage (login token, in the phone's secure storage)
  theme/               tokens.ts (colours, radii, 3D depths, CSS patterns), fonts.ts, typography.ts
  components/ui/       component kit, import from '@/components/ui' (see "Component kit" below)
  components/quest/    QuestCard, QuestCover, SlotInfo, LocationTag, QuestFeatureCard, HScroll
  components/…         notif/ (Notifikasi, shared with Brand), wallet/ (TxRow), menu/ (MenuItem),
                       explore/, work/ (Kerjakan parts), kyc/ (KYC parts)
  components/brand/    Brand parts: create/ (BuatQuest, shared by /b/buat and /b/buat/[id]), home/ (ShortcutCard),
                       players/ (InviteSheet), report/ (Laporan), review/ (PlayerSummary, Approve/Reject sheets),
                       wallet/ (PaymentSheet)
  components/camera/   LiveCamera: live expo-camera preview in the mockup's frame (or the simulated frame)
  components/dev/      dev-menu triggers
scripts/
  compare/             mockup ↔ app screenshot comparison
  parity/              mockup ↔ port logic comparison (frozen clock, seeded random)
  e2e/                 the app on a real API, end to end
  make-icons.mjs       icon generator
```

Theme rules:
- Colours, radii and patterns come from `src/theme/tokens.ts`. They're named after the CSS
  variables in the mockup's `styles.css` (`--surface-2` → `colors.surface2`).
- Always render text with `<Txt>`. It maps weight → font family (required for custom fonts on
  Android) and converts the mockup's `em` letter-spacing.
- RN 0.88 supports CSS `boxShadow` and `backgroundImage` gradients natively, so the mockup's
  3D buttons and grid patterns port almost verbatim.

## Routes

Same paths as the mockup's `App.jsx` (hash routes there, real paths here):

| Path | Screen |
|---|---|
| `/` | Splash. After 1.5 s: signed in → role home; else `/onboarding` (first run) or `/peran` |
| `/onboarding`, `/peran` | Onboarding slides, role choice (no Admin XON login: that's the web app) |
| `/masuk/player`, `/masuk/player?baru=1` | Phone + OTP login; new-player sign-up → `/p/minat` → `/p/kyc` |
| `/masuk/brand`, `/daftar/brand` | Email + password + 2FA login; brand sign-up with KYB (6 steps) |
| `/sukses?d=…` | Shared success screen (`showSuccess({...})`: the mockup's router state as JSON) |
| `/p/*`, `/b/*` | Player / Brand areas behind the role guard (not signed in → `/peran`, other role → its home) |
| `/p/(tabs)/…`, `/b/(tabs)/…` | Tab screens with the bottom nav (headless expo-router tabs + the kit's `BottomNav`) |
| `/p/beranda`, `/p/jelajah?kat=&urut=&mode=peta`, `/p/quest`, `/p/dompet`, `/p/profil` | Player tabs: home, explore (list / map, filters), my quests, wallet, profile |
| `/p/quest/[id]`, `/p/kerja/[pid]` | Quest detail (take, report); doing a quest (tasks, GPS, camera proof, checks, status, rating, dispute) |
| `/p/tarik`, `/p/target`, `/p/level`, `/p/kyc`, `/p/minat`, `/p/notifikasi` | Withdraw, saving target, level & badges, identity check, interests, notifications |
| `/b/beranda`, `/b/quest`, `/b/dompet`, `/b/profil` | Brand tabs: home, my quests, wallet, profile (the centre "+" opens `/b/buat`) |
| `/b/buat`, `/b/buat/[id]` | Create a quest (templates, moderation, escrow) / edit one |
| `/b/quest/[id]`, `/b/tinjau/[pid]`, `/b/player` | Manage a quest; review a proof (approve & pay / reject); find & invite players |
| `/b/topup`, `/b/paket`, `/b/laporan`, `/b/laporan/[id]`, `/b/kyb`, `/b/notifikasi` | Top up, packages, reports, KYB status, notifications |
| `/dev`, `/dev/data`, `/dev/kit`, `/dev/tema` | Hidden dev menu and developer pages |

## Component kit

`src/components/ui` ports the mockup's `ui.jsx`, `Layout.jsx` and every component class in
`styles.css`. Browse it in the app at **/dev/kit** (dev menu → Komponen).

| Mockup | Kit |
|---|---|
| `.screen`, `.topbar`, `.icon-btn`, `.bottomnav`, `.nav-fab`, `.cta-bar` | `Screen`, `TopBar`, `IconButton`, `BottomNav`, `CtaBar` |
| `.card` (+ `flat`, `tap`, `outline-*`), `.glass`, `.hero`, `.banner.*` | `Card`, `Glass`, `Hero`, `Banner` |
| `.badge.*`, StatusBadge, `.tier`, `.xp`, `.tag`, `.chip(s)`, `.tabs`, BrandName | `Badge`, `StatusBadge`, `Tier`, `XpTag`, `Tag`, `Chip`/`Chips`, `SegTabs`, `BrandName` |
| `.bar`, Ring, `.steps`, `.dots`, `.spinner` | `ProgressBar`, `Ring`, `Steps`, `Dots`, `Spinner` |
| `.field`, `.input`, `.search`, `.stepper`, `.select-tile`, `.upload`, `.file-row`, `.toggle`, `.checkbox`/`.check-item`, `.radio` | `Field`, `Input`, `Search`, `Stepper`, `SelectTile`, `Upload`, `FileRow`, `Toggle`, `Checkbox`/`CheckItem`, `Radio` |
| `.section-head`, `.link`, `.list-item`, `.list-ic`, `.menu-group`, `.kv`, `.bullet`, `.info-tile`, `.stat`, `.timeline`, `.check-row`, AutoChecks, Empty | `SectionHead`, `Link`, `ListItem`, `ListIc`, `MenuGroup`, `Kv`, `Bullet`, `InfoTile`, `Stat`, `Timeline`/`TlItem`, `CheckRow`, `AutoChecks`, `Empty` |
| `.cat`, `.badge-tile`, `.success-ic`, Avatar(s), Stars | `Cat`, `BadgeTile`, `SuccessIcon`, `Avatar`/`Avatars`, `Stars` |
| Sheet, Toast, Confetti | `Sheet` (native modal), `ToastHost` (mounted globally) / `ToastView`, `Confetti` |
| MapView, `.camera`, ProofThumbs | `MapView`, `CameraFrame`, `ProofThumbs` (shows real photos when taken); live camera: `components/camera/LiveCamera` |
| `<input type="date">` | `DateField` (system date picker on the phone, the real input on web) |
| `.row`, `.grow`, `.stack`, `.divider`, CSS grids | `Row`, `Grow`, `Stack`, `Divider`, `Divided`, `Grid` |

**Text inherits like CSS.** `Txt` without a preset inherits size, weight and colour from the
nearest `Txt` or `<Inherit>`. Containers such as `Banner`, `Badge` and `Chip` set it for their
children, and `<Ic icon={…}>` draws a lucide icon in the inherited colour (`currentColor`).

**CSS quirks to copy when porting a screen** (each found with the pixel diff):
- *Line-box strut:* small inline text in a 16px block (`<b class="small">` inside a `div`,
  `<span class="xs">` inside `.grow`) still gets ~20px lines. Use `<Txt … strut>`. A block
  with its own size class (`<p class="xs">`, `display: block`) doesn't need it.
- *Inline content alone in a block line* (an SVG, Stars, a textarea) gets the 16px font's
  4px descent below it. `Input multiline` and `Upload` already include it; elsewhere add `paddingBottom: 4`.
- *Specificity surprises:* `.card.tap` makes `.feature-card` full width (built into
  `QuestFeatureCard`); `.field .hint` stays muted even with `text-danger`.
- *`::before` / `::after` aren't border-box:* the timeline markers are 14px + a 3px border.
- *Snap carousels* (`.hscroll`) snap the first card flush to the left edge: `HScroll snap`.
- `.btn`, `.badge` and `.tier` are `inline-flex`. The kit wraps them in `Inline`, so they keep their
  own width in a column and centre in a row, like the browser does.

## Data & logic

Screens read state through hooks (`useMe`, `usePlayerFinance`, `useQuestHelpers`…) and change
it only through `useApi()`: one method per mockup action, e.g. `api.takeQuest({ questId })`. The
API takes the same payload a backend would and returns server-style ids. Behind it are two backends
(`store/backend.ts`), and screens don't know which one is on:

- **Contoh**: `createLocalApi` runs the action against the local reducer.
- **Server**: `createServerClient` (`@xon/shared/client`) sends it to the API, then fetches the new state into the same
  local store. Toggles change right away and are undone if the server refuses.

A server can refuse or be unreachable, so screens wrap calls in `attempt`: `const done = await attempt(api.takeQuest(…)); if (!done) return;`.
When the call failed it shows the reason and answers null. The screen takes no taps meanwhile, so nothing is sent twice;
`{ block: false }` is for small things like toggles.

Admin decisions (KYB, KYC, first-quest review, disputes, takedowns) are
on `useStore().admin`, and demo controls (switch role, reset…) are on `useStore().demo`. Both are
for the dev menu only.

State is saved to AsyncStorage (sample data and server data apart) and reloaded on launch. The splash screen stays
up until it's loaded. As in the mockup, brand approvals past 48 h are applied on launch and once
a minute.

## Roadmap

1. ✅ Scaffold + theme (tokens, fonts, 3D button, hero, splash, comparison tooling)
2. ✅ Port logic: data, store on AsyncStorage, formatting, API layer, simulated services, parity check
3. ✅ Component kit (every mockup component, gallery at /dev/kit, pixel-diffed against the mockup)
4. ✅ Auth (onboarding, role choice, OTP / email + 2FA login, new-player setup, brand KYB registration),
   role guards, tab shells, hidden dev menu with the admin simulator
5. ✅ Player screens (home, explore with map, quest detail, doing a quest with real GPS + camera,
   my quests, wallet, withdraw, saving target, level, profile, KYC with real camera, notifications)
6. ✅ Brand screens (home, my quests, create/edit a quest with templates + moderation + escrow,
   manage a quest, review proof with approve & pay / reject, find & invite players, wallet,
   top up, packages, reports, KYB status, profile, notifications)

GPS and camera are real since phase 5 (with a simulated mode); KYC verification stays simulated
behind `IdentityService`, so a KYC SDK can replace it later.
