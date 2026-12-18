# Sneaker Vault

Personal sneaker collection tracker. Static site (HTML + vanilla JS, no build step) on GitHub Pages at `sneakervault.site`, with data and login in Supabase.

## Running locally

```bash
python3 -m http.server 5500   # then open http://localhost:5500
```

Sign in with the Supabase Auth account (same user as money-map). There is no backend of our own: the browser talks directly to Supabase, Open-Meteo and the image hosts.

## Project structure

```
index.html       # Collection — filters, infinite scroll
sneaker.html     # Detail (?id=)
add.html         # Add form
edit.html        # Edit form + image framing editor (?id=)
shelves.html     # Shelved pairs
boxes.html       # Boxed pairs
rotation.html    # Pairs in rotation (at the front door)
login.html       # Supabase email/password sign-in
CNAME            # sneakervault.site
manifest.webmanifest  # PWA manifest (installable as an app)
js/
  supabase.js    # Client (URL + publishable key), table name
  auth.js        # requireAuth() → redirect to login.html?next=…, signOut()
  layout.js      # Navbar, weather widget, picker panel (shared chrome), fetchAllSneakers()
  cards.js       # BRANDS / OCCASIONS / SIZES, card + tag rendering, esc(), shuffle()
  form.js        # Add/edit form fields, readForm()
  editor.js      # Image framing editor
  picker.js      # What to Wear? picker
  viewer.js      # Full-screen picture viewer on the detail page
  weather.js     # Open-Meteo (Amsterdam)
static/
  style.css              # All custom styles
  sneaker-outline.svg    # Overlay for image editor (high-top side view, toe left, 4:3 viewBox)
  logos/jumpman.svg      # Jordan logo
  icons/                 # App icons (192, 512, apple-touch-icon 180)
scripts/
  migrate_sqlite_to_supabase.py   # One-off SQLite → Supabase import (already run)
  bump-version.sh                 # Sets the ?v= cache-busting version on all JS/CSS links
```

Pages are plain HTML with an inline `<script type="module">`; each calls `initLayout()` first, which checks the session and injects the navbar and picker. `body.auth-pending` hides `<main>` until the session is confirmed.

## Supabase

- Project `filmavond` (ref `gmxhporxvtgiagboaccf`), shared with money-map (`hb_*`) and the filmavond tables. All Sneaker Vault tables use the `sv_` prefix. Don't touch other tables.
- supabase-js v2 is loaded as an ES module from jsDelivr.
- Only the **publishable key** goes in the frontend. Never the service role key. Safety relies on RLS being enabled on every `sv_` table.
- Schema changes: apply via a Supabase migration (MCP `apply_migration` or SQL editor) and document them here.

### Table `sv_sneakers`

| Column | Type | Notes |
|---|---|---|
| `id` | bigint identity PK | |
| `user_id` | uuid | default `auth.uid()`, FK `auth.users` |
| `brand` | text not null | one of `BRANDS` in the UI |
| `model_name` | text not null | |
| `nickname` | text | |
| `colorway` | text | |
| `image_url` | text | URL only, no image storage |
| `image_profile_url` / `image_top_url` | text | optional side and top views (URL only); detail page shows Main/Profile/Top thumbnails only when at least one is set (migration `sv_sneakers_profile_top_images`, 2026-12-17) |
| `season` | text | `'Summer'` or `'Winter'` |
| `storage_place` | text | `'Shelves'`, `'Boxes'` or `'In rotation'` (pairs at the front door); check constraint `sv_sneakers_storage_place_check` (migration `sv_sneakers_storage_in_rotation`, 2026-12-16). UI list: `STORAGE_PLACES` in `js/cards.js` |
| `occasion` | text | exactly one of `'Special Occasions'`, `'Office'`, `'Casual'`, `'Workout'`, `'Vacation'`, `'Beater'` |
| `size` | text | `'44.5'` or `'45'` |
| `style_code` | text | optional brand product code, e.g. `HF3450-800` (migration `sv_sneakers_style_code`, 2026-12-17) |
| `image_zoom` | numeric | default `1.0` |
| `image_x` / `image_y` | numeric | % offset, default `0` |
| `created_at` / `updated_at` | timestamptz | `updated_at` set by trigger `sv_set_updated_at` |

RLS: four owner-only policies (select/insert/update/delete) on `user_id = auth.uid()`, `authenticated` role only.

### Read-only viewer (Claude's login)

A second Supabase Auth account lets Claude open the live site with the real collection when checking changes (migrations `sv_readonly_viewer` and `sv_readonly_viewer_storage`, 2026-12-17). Credentials live only in the Claude cloud environment as `SV_READONLY_EMAIL` / `SV_READONLY_PASSWORD`, never in the repo.

- `public.sv_is_readonly_viewer()` is true only for that account's uid.
- Extra select policy on `sv_sneakers` lets it read Michel's rows.
- Statement trigger `sv_block_readonly_viewer` on **every** `public` table raises `read-only account` on insert/update/delete/truncate (also stops security-definer functions like `create_household`).
- Restrictive select policy `sv readonly viewer no read` on every non-`sv_` table, and a restrictive policy on `storage.objects`.
- **New tables don't get this automatically**: when creating a table in `public`, add the `sv_block_readonly_viewer` trigger (and, for non-`sv_` tables, the restrictive select policy).

## Key behaviours

**Image positioning** — stored as percentages for screen-size independence:
```css
transform: translate(calc(-50% + X%), calc(-50% + Y%)) scale(zoom)
```
The editor uses pointer events: one pointer (mouse or finger) drags, converted to % of canvas size; two fingers pinch to zoom; the mouse wheel zooms too. The canvas has `touch-action: none` so the page doesn't scroll while editing. The overlay `static/sneaker-outline.svg` is a generic high-top side view (no logos), toe left, with a 4:3 viewBox matching the canvas, so it needs no CSS offset; ⇄ Flip mirrors it. It keeps the old outline's footprint (x 45–355, sole at y 250) so earlier framings still line up. It's only a guide: framing values never depend on it. Cards on index, shelves, boxes and rotation all apply it.

**Collection & infinite scroll** — `index.html` fetches all pairs in one query, shuffles once (Fisher–Yates) and renders 12 at a time as the sentinel scrolls into view. Filters are applied client-side.

**Filter row** — one row on `index.html`: storage (All / Shelves / Boxes / 🚪 In rotation) left, then a thin divider and occasion chips (`#tagTabs`, only occasions present in the collection, in `OCCASIONS` order; "Special Occasions" is labelled "Special"), then brand tabs right-aligned. Occasion is an exact match (Casual = only Casual, unlike the picker). Clicking an active occasion or brand chip deselects it. Storage, occasion and brand combine (AND); when nothing matches, "No pairs match these filters" with a Clear filters button. Desktop: chips a bit tighter (≥768px) so all fit on one row at 1280px; narrower desktops wrap the brands to a second line. Phone: one row that scrolls sideways. No season filter yet (Michel's choice, 2026-12-17).

**Search** — magnifier button right of the "My Collection" title on `index.html`; click (or `/` on desktop) expands it into a field. Filters as you type; every word must appear in brand, model, nickname, colorway or style code (case and accents ignored, and a squashed copy so `hf3450800` finds `HF3450-800`). Combines (AND) with storage/occasion/brand; the count badge shows "7 of 16" while anything filters. ✕ or Esc clears, Esc on an empty field or tapping away from it folds it back to the icon; Clear filters also clears the search. Phone: an open field takes its own full-width line under the title (16px, no iOS zoom); below 340px the page title shrinks so title, count and icon share one line.

**Brand tabs** — only Jordan and Nike (each when present in the collection) get a logo tab, plus Other (`LOGO_BRANDS` / `brandGroup()` in `index.html`). Other matches every pair whose brand is not Jordan or Nike (Adidas, Puma, Reebok, Other, …); stored brand values stay as they are (Michel's choice, 2026-12-17). The form still offers `BRANDS = ['Jordan', 'Nike', 'Adidas', 'Puma', 'Reebok', 'Other']` from `js/cards.js`. Nike logo from the Simple Icons CDN, Jordan from `static/logos/jumpman.svg` (red via CSS filter); logos turn white when active.

**Brand logos** — `.brand-logo { height: 16px; }`, `.filter-tab .brand-logo { height: 28px; }`, `.brand-logo-jordan` red filter, `.filter-tab.active .brand-logo` white.

**What to Wear? picker** (`js/picker.js`):
- Occasion buttons: Casual / Office / Workout / Special (`OCCASION_TIERS`). Casual → Casual + Office + Vacation + Beater; Office, Workout and Special Occasions → only their own occasion.
- Summer: everything except Boxes + Winter (In rotation is treated like Shelves). Special Occasions skips this storage rule (often boxed on purpose).
- Winter: everything except season Summer (shelved too), for every occasion.
- Below 768px each label sits above its toggle so the four occasion buttons fit at 320px.
- 5-card carousel, middle card is the pick.

**Mobile layout** — breakpoints in one block at the end of `style.css`. Navbar: desktop is one row (brand, centred What to wear?, weather, + Add Sneaker, ⋯ menu); 768–991px the same row without centring; below 768px it wraps to brand + weather + ⋯ on top and two equal half-width buttons (What to wear? filled, + Add Sneaker outlined) below. Sign out lives in the ⋯ menu (`initNavMenu` in `layout.js`, shows the signed-in email). Weather shows 💧 instead of the word "rain" below 992px and only the temperature below 340px. Below 768px also the filter row scrolls sideways, the editor panels stack, form fields are 16px (no iOS zoom on focus), the weather widget drops its condition text (fits 320px) and the picker shows 3 cards. The picker panel slides with `transform`, not `bottom`.

**Installable app** — every page links `manifest.webmanifest` (standalone, theme `#ff6200`) plus an apple-touch-icon. No service worker; Chrome no longer requires one to install. `layout.js` catches `beforeinstallprompt` and shows its own install banner (dismissal kept in `localStorage` `sv-install-dismissed`), because Chrome's own Android prompt rarely appears. New pages must copy the three manifest/theme/icon lines in `<head>`.

**Cache-busting** — every local module import (`from './js/x.js?v=…'`, also between files in `js/`) and the `style.css` link carry the same `?v=` version. GitHub Pages lets browsers cache files for 10 minutes, so without it a phone can combine a fresh file with an old cached one and the page stays white (happened with `STORAGE_PLACES` on 2026-12-16). **Run `scripts/bump-version.sh` in every PR that changes JS or CSS.** Keep the version identical everywhere: the same module under two URLs loads twice (two Supabase clients). New imports must include `?v=` too; the script fixes them.

**Full-screen viewer** (`js/viewer.js`) — on `sneaker.html`, tapping the picture or the magnifier button opens the shown view full screen. Pinch or wheel/trackpad zooms (up to 5×) around the finger/cursor, double-tap/click toggles 2.5×, drag pans when zoomed (clamped so no empty edges). At 1× a horizontal swipe, the ‹ › arrow buttons, the dots or the arrow keys switch between Main/Profile/Top (only views that exist). Esc, ✕ or the phone's back button close it (it pushes a history entry). Zoom is never stored.

**Weather** — `js/weather.js` calls Open-Meteo for Amsterdam (52.3676, 4.9041) from the browser; widget stays hidden on failure.

## Design system

- Colors: white background, Nike Orange `#ff6200` accents
- Fonts: Bebas Neue (headings), DM Sans (body) from Google Fonts
- Bootstrap 5 via CDN
- Card hover: dark overlay + orange border
- Tag colours: classes `tag-season`, `tag-winter`, `tag-casual`, `tag-office`, `tag-workout`, `tag-vacation`, `tag-special`, `tag-beater` in `style.css`

## Active TODOs

1. ~~Better sneaker outline SVG~~ (done: high-top outline)
2. More filter tags on the homepage: season (occasion done)
3. ~~Sneaker search: a small search icon that expands into a search field~~ (done)
4. Brand logo on homepage cards instead of brand text
5. Wishlist with prices (`sv_wishlist`) — see MIGRATION.md "Na de migratie"
