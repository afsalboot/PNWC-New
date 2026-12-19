@AGENTS.md

# PNWC Equipment Lending

Hospital equipment lending app: lend equipment to borrowers, receive returns, track inventory and team access. Next.js 16 (App Router, JavaScript/JSX), React 19, Tailwind CSS v4, MongoDB (Mongoose), JWT cookie auth. Also packaged as an Android app with Capacitor (`android/`, `capacitor.config.ts`).

## Commands

- `npm run dev`: dev server
- `npm run build`: production build (run it to verify changes; there is no test suite)
- `npm run lint`: ESLint (must report 0 errors)
- `npm run mobile:sync | mobile:open | mobile:debug`: Capacitor Android
- `npm run mobile:release` (with `CAP_SERVER_URL` set to the live URL): signed release APK and Play Store AAB, under `android/app/build/outputs/`

## Layout

- `src/app/`: routes. Every signed-in page is a client component wrapped in `AppLayout`. `(auth)/` holds login and account access. `api/` holds route handlers.
- `src/server/`: models, services, auth, validation. Server-only code.
- `src/components/app/`: all UI.
  - `ui.jsx`: barrel. Always import UI from `@/components/app/ui`.
  - `AppShell.jsx`: `AppLayout` (sidebar, top bar, page header, search, status message, bottom nav).
  - `navigation.jsx`: `Sidebar`, `BottomNav`, `Avatar`, `LendAction`, nav icons.
  - `forms.jsx`: `Field`, `Dropdown`, `TextArea`, `StepperField` (− n + number), `ChoiceField` (short option lists as chips), `UploadField`, `ReadOnlyField`, `FieldShell`, `AsyncForm`, `LoadingButton`, `FormAlert`.
  - `CalendarPicker.jsx`: date and date-range picker (`yyyy-mm-dd` strings; range is `{ start, end }`).
  - `overlays.jsx`: `Modal`, `ModalFooter`, `ConfirmationDialog`, `ActionMenu`, `RecordActions`.
  - `display.jsx`: `Pill`, `SectionHeader`, `DataPanel`, `EmptyState`, `FilterBar`, `DetailPage`, `DetailGrid`, `ProductList`, `StatTile`, `TransactionList`, `PageSkeleton`.
  - `Popover.jsx`: anchored popover on desktop, bottom sheet on phones; also `useIsMobile`, `useBodyScrollLock`.
  - Feature modals: `IssueModal` (lend flow), `EquipmentModal` (add/edit), `BulkEquipmentModal`, `BorrowerFormModal` (add/edit; its `BorrowerFields` is reused by the lend flow's new-borrower form), `TeamManagement`.
  - `constants.js`: `views` (navigation), `api()` fetch helper, `request()` (fetch that turns network failures into readable "You're offline" / "Can't reach the server" errors with `error.network = true`), `formatDate`, option lists. `request()` gives up after 20 s (`timeout` option; uploads use 90 s) with a readable error. A 401 from `api()` fires the `pnwc:signed-out` event, and `AuthContext` sends the person to the login page (`/api/auth/me` also clears a dead cookie). Never call `fetch` directly in client code; use `api()` or `request()`.
  - `usePnwcData.js`: `usePnwcData(["equipment", "transactions"])` loads only the resources a page names (stats, borrowers, equipment, transactions, users). Results are cached across pages and refreshed in the background, so page switches don't flash a loading state; parallel requests are shared. Call `loadData()` after a change to fetch fresh data. `clearPnwcData()` runs on sign-out and when a different account signs in.
  - `NativeShell.jsx`: mounted once in the root layout. Handles the animated launch splash (`AnimatedSplash.jsx`, once per app launch; preview in a browser with `?splash=1`, or the app version with `?splash=handoff`; WebP images in `public/splash/`), the status bar, Android back button (closes an open modal or sheet first), keyboard state (`data-keyboard="open"` on `<html>`, which hides the bottom bar) and the offline banner.
  - `SettingsSections.jsx`: `SettingsCard`, `SettingRow`, `Switch` and `DeleteAccountSetting` for the Settings page (`/settings`: fingerprint sign-in, team access for super admins via `TeamManagement`, delete account). Profile (`/profile`) holds only personal details. Sign out lives only in the account menu (top bar).
  - `fingerprint.js` + `FingerprintLogin.jsx`: fingerprint sign-in in the Android app (`FingerprintPlugin.java`). After a password sign-in the login page offers to turn it on; the phone then keeps a server-issued device key (`/api/auth/device-key`, model `DeviceKey`, only its hash is stored) encrypted behind the fingerprint, and the fingerprint button under "Sign in" trades it for a session (`/api/auth/device-login`). Signing out keeps it; Settings has the on/off switch. Keys expire after 90 days unused and are deleted with the account. In a browser or older app builds it reports "not available" and nothing shows.
  - `native.js`: `hapticSuccess`, `hapticTap`, `isNativeApp`, `saveAndShareFile` (saves to Documents/PNWC and opens the share sheet in the app; downloads in a browser). Every helper is a no-op or falls back in a browser.

## Design system

Tokens live in `src/app/globals.css` under `@theme`, so they work as Tailwind utilities:

- Colours follow the logo with a 60:30:10 split: 60% neutrals, 30% `brand-50…950` (violet; `brand-900` = #3b2468 is the sidebar and primary button colour), 10% `accent-50…950` (pink; the Lend action, active navigation, highlights). `logo-pink`, `logo-violet`, `logo-blue` and `logo-heart` are the raw logo colours, for gradients. Use `emerald` for good or available statuses. Neutrals are `canvas` (page bg), `surface` (cards), `subtle` (inset bg), `line` / `line-strong` (borders), `ink` / `ink-soft` (text), `muted` / `faint` (secondary text). For status tones use Tailwind's `sky`, `amber` and `rose`.
- Radius tokens are `rounded-card` and `rounded-control`. Shadow tokens are `shadow-card`, `shadow-raised` and `shadow-overlay`. Font tokens are `font-sans` and `font-display`.
- Component classes (in `@layer components`): `btn` + `btn-primary | btn-secondary | btn-ghost | btn-danger | btn-danger-outline`, plus `btn-sm` and `btn-icon`. Other classes: `input`, `label`, `card`, `eyebrow`, `badge`, `skeleton`, `native-required`.

Rules:

- **Never use `!important` utilities (`!p-4`, `p-4!`) or raw hex colours in JSX.** Base and component styles are layered, so plain utilities already win. Add a token if a colour is missing.
- Don't add global element selectors outside `@layer base`.
- Reuse the kit before writing new markup: forms use `Field` / `AsyncForm` / `LoadingButton`; modal actions go in `<ModalFooter>` inside the form grid; row menus use `RecordActions`; empty lists use `EmptyState`.
- Labels are sentence case ("Return date", not "RETURN DATE"). Buttons say what they do ("Save changes", "Lend equipment").
- Inputs must stay at 16px or larger on phones (the `.input` class does this) to stop iOS zooming on focus.
- `Pill` picks its colour from the status text; add new statuses to `pillTones` in `display.jsx`.

## Responsive behaviour

Breakpoints: phone < 640 (`sm`), tablet 768–1023 (`md`), desktop ≥ 1024 (`lg`).

- Navigation: phones get a top bar plus a bottom tab bar with a raised center "Lend" button (`md:hidden`). Tablets get an 84px icon rail. Desktop gets a 256px sidebar. Content offsets are `md:pl-[84px] lg:pl-64`.
- Nav items come from `views` in `constants.js`. `bottomNav: false` keeps an item out of the phone tab bar (the bar fits 4 tabs). `roles: [...]` restricts an item.
- Dropdowns, the calendar and action menus open as **bottom sheets on phones** (via `Popover`). Modals are bottom sheets on phones and centered from `sm` up.
- Lists are cards on phones and table rows from `md` up (see `TransactionList` and the borrowers page). `FilterBar` collapses behind a "Filters" toggle below `md`.
- Respect safe areas (`env(safe-area-inset-*)`). The viewport uses `viewportFit: "cover"` for the Android/iOS shell.
- Pages need bottom padding for the tab bar on phones. `AppLayout` adds it already; custom full-screen views must add it themselves.

## Conventions

- Page header: pass `title`, `description` and `actions` to `AppLayout`. Search appears automatically for views listed in `searchableViews` when `onSearch` is passed.
- Deep links: `/transactions?issue=1` opens the lend modal, `/equipment?add=1` opens add equipment, `/borrowers?add=1` opens add borrower, and `/equipment?bulk=1` opens bulk import. `LendAction` dispatches the `openIssueEquipment` window event when you are already on Transactions.
- Page files (`page.jsx`) may export only the default component. Put shared components in `src/components/app/`.
- `next/image`: use `preload`, not the deprecated `priority`. User-uploaded Cloudinary photos currently use `<img>`, which causes lint warnings but is allowed.
- Run `cap sync` with `CAP_SERVER_URL` set (the live URL), or the synced Android config loses its `server.url`.
- The Android app loads the live site. `webDir` is `native-shell/`. Its `offline.html` is generated on every sync from `scripts/native/offline.template.html` (live URL and logo inlined; Capacitor serves only that one file locally, so it must be self-contained) and is shown via `server.errorPath` when the site can't load. It retries on its own when the connection returns. Capacitor's JS bridge is not available on that page.
- Launch splash: the native splash shows the logo mark (`drawable-nodpi/splash_mark.webp`) and stays up (`launchAutoHide: false`) until `AnimatedSplash` calls `SplashScreen.hide()`. The web splash starts from the native mark's size and position (the `PnwcSplash` plugin, `SplashInfoPlugin.java`, reports it), then reveals the name. `MainActivity` hides the native splash itself on the offline page and after 10 s as a backstop. An inline `splashGuard` script in `layout.jsx` hides the page until `AnimatedSplash` shows. If you change the mark image, update `nativeMarkWidth` in `AnimatedSplash.jsx`.
- Release builds use R8 (`minifyEnabled`, `shrinkResources`). Capacitor's consumer rules keep plugin classes; test a release build after adding native code.
- Don't run `git stash` in this repo: Android Studio/Gradle can lock files under `android/`, which leaves a stash half-applied.
