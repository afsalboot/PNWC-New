@AGENTS.md

# PNWC Equipment Lending

Hospital equipment lending app: lend equipment to borrowers, receive returns, track inventory and team access. Next.js 16 (App Router, JavaScript/JSX), React 19, Tailwind CSS v4, MongoDB (Mongoose), JWT cookie auth. Also packaged as an Android app with Capacitor (`android/`, `capacitor.config.ts`).

## Commands

- `npm run dev`: dev server
- `npm run build`: production build (run it to verify changes; there is no test suite)
- `npm run lint`: ESLint (must report 0 errors)
- `npm run mobile:sync | mobile:open | mobile:debug | mobile:release`: Capacitor Android

## Layout

- `src/app/`: routes. Every signed-in page is a client component wrapped in `AppLayout`. `(auth)/` holds login and account access. `api/` holds route handlers.
- `src/server/`: models, services, auth, validation. Server-only code.
- `src/components/app/`: all UI.
  - `ui.jsx`: barrel. Always import UI from `@/components/app/ui`.
  - `AppShell.jsx`: `AppLayout` (sidebar, top bar, page header, search, status message, bottom nav).
  - `navigation.jsx`: `Sidebar`, `BottomNav`, `Avatar`, `LendAction`, nav icons.
  - `forms.jsx`: `Field`, `Dropdown`, `TextArea`, `UploadField`, `ReadOnlyField`, `FieldShell`, `AsyncForm`, `LoadingButton`, `FormAlert`.
  - `CalendarPicker.jsx`: date and date-range picker (`yyyy-mm-dd` strings; range is `{ start, end }`).
  - `overlays.jsx`: `Modal`, `ModalFooter`, `ConfirmationDialog`, `ActionMenu`, `RecordActions`.
  - `display.jsx`: `Pill`, `SectionHeader`, `DataPanel`, `EmptyState`, `FilterBar`, `DetailPage`, `DetailGrid`, `ProductList`, `StatTile`, `TransactionList`, `PageSkeleton`.
  - `Popover.jsx`: anchored popover on desktop, bottom sheet on phones; also `useIsMobile`, `useBodyScrollLock`.
  - Feature modals: `IssueModal` (lend flow), `EquipmentModal`, `BulkEquipmentModal`, `BorrowerFormModal`, `TeamManagement`.
  - `constants.js`: `views` (navigation), `api()` fetch helper, `formatDate`, option lists.
  - `usePnwcData.js`: loads dashboard, borrowers, equipment, transactions and users for a page.
  - `NativeShell.jsx`: mounted once in the root layout. Handles the status bar, splash hide, Android back button (closes an open modal or sheet first), keyboard state (`data-keyboard="open"` on `<html>`, which hides the bottom bar) and the offline banner.
  - `native.js`: `hapticSuccess`, `hapticTap`, `isNativeApp`, `saveAndShareFile` (saves to Documents/PNWC and opens the share sheet in the app; downloads in a browser). Every helper is a no-op or falls back in a browser.

## Design system

Tokens live in `src/app/globals.css` under `@theme`, so they work as Tailwind utilities:

- Colours: `brand-50…950` (deep hospital green; `brand-900` = #143e34 is the primary), plus neutrals `canvas` (page bg), `surface` (cards), `subtle` (inset bg), `line` / `line-strong` (borders), `ink` / `ink-soft` (text), `muted` / `faint` (secondary text). For status tones use Tailwind's `sky`, `amber` and `rose`.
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
- Deep links: `/transactions?issue=1` opens the lend modal, `/equipment?add=1` opens add equipment, and `/equipment?bulk=1` opens bulk import. `LendAction` dispatches the `openIssueEquipment` window event when you are already on Transactions.
- Page files (`page.jsx`) may export only the default component. Put shared components in `src/components/app/`.
- `next/image`: use `preload`, not the deprecated `priority`. User-uploaded Cloudinary photos currently use `<img>`, which causes lint warnings but is allowed.
- Run `cap sync` with `CAP_SERVER_URL` set (the live URL), or the synced Android config loses its `server.url`. `webDir` is `out/`, which needs at least an `index.html`.
- Don't run `git stash` in this repo: Android Studio/Gradle can lock files under `android/`, which leaves a stash half-applied.
