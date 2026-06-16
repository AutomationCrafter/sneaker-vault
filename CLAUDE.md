# Sneaker Vault

Personal sneaker collection tracker. Flask + SQLite, hosted locally on a Raspberry Pi.

## Running the app

```bash
pip install -r requirements.txt
python app.py          # serves on 0.0.0.0:5000
```

Database (`sneakers.db`) is auto-created and migrated on startup via `init_db()` in `database.py`.

## Project structure

```
app.py           # All Flask routes — website pages + REST API
database.py      # SQLite init, migrations, get_db() helper
requirements.txt # flask, requests
sneakers.db      # SQLite database (auto-created)
templates/
  base.html      # Layout, navbar, weather widget, What to Wear? picker
  index.html     # Collection page — infinite scroll + filter tabs
  detail.html    # Single sneaker
  add.html       # Add form
  edit.html      # Edit form + image position editor
  shelves.html   # /shelves page
  boxes.html     # /boxes page
static/
  style.css              # All custom styles
  sneaker-outline.svg    # Overlay for image editor
  logos/
    jumpman.svg          # Jordan Jumpman logo (used in brand filter buttons)
```

## Database schema

Table: `sneakers`

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `brand` | TEXT | |
| `model_name` | TEXT | |
| `nickname` | TEXT | |
| `colorway` | TEXT | |
| `image_url` | TEXT | URL only — no local image storage |
| `season` | TEXT | `'Summer'` or `'Winter'` |
| `storage_place` | TEXT | `'Shelves'` or `'Boxes'` |
| `occasion` | TEXT | `'Special Occasions'`, `'Office'`, `'Casual'`, `'Workout'`, `'Vacation'`, or `'Beater'` |
| `image_zoom` | REAL | Default `1.0` |
| `image_x` | REAL | % offset, default `0.0` |
| `image_y` | REAL | % offset, default `0.0` |
| `created_at` | DATETIME | |

Schema migrations live in `database.py:init_db()` — add new `ALTER TABLE` checks there. Table recreation is allowed only when changing a CHECK constraint (SQLite limitation), using the create-new / copy-data / drop-old / rename pattern to preserve all data.

## REST API

| Method | Path | Description |
|---|---|---|
| GET | `/api/sneakers?offset=0&limit=12&storage=Shelves&brand=Nike` | Paginated list, filterable by storage and/or brand |
| GET | `/api/sneakers/<id>` | Single sneaker |
| POST | `/api/sneakers` | Create |
| PUT | `/api/sneakers/<id>` | Update |
| DELETE | `/api/sneakers/<id>` | Delete |

## Key behaviours

**Image positioning** — stored as percentages (not pixels) for screen-size independence. Applied via:
```css
transform: translate(calc(-50% + X%), calc(-50% + Y%)) scale(zoom)
```
The editor converts mouse drag to % of canvas size.

**Infinite scroll** — main page loads 12 sneakers in random order; JS fetches the next batch via `/api/sneakers?offset=N`. Active storage and brand filters are passed as query params.

**Brand filter** — `BRANDS = ['Jordan', 'Nike', 'Adidas', 'Puma', 'Reebok', 'Other']` defined in `app.py`. On the homepage, filter buttons for storage (All / Shelves / Boxes) and brands present in the collection sit in one row — storage left, brands right-aligned. Brand buttons show logo images for Nike (simpleicons CDN) and Jordan (local Jumpman SVG, rendered red via CSS filter); logos turn white when the button is active. Clicking an active brand tab deselects it. Storage and brand filters are independent and combinable. The brand field on add/edit forms is a `<select>` using this list.

**Brand logos** — `.brand-logo { height: 16px; }` for card use, `.filter-tab .brand-logo { height: 28px; }` for buttons. `.brand-logo-jordan` applies a red CSS filter to the Jumpman SVG. `.filter-tab.active .brand-logo` overrides to white.

**What to Wear? picker eligibility:**
- Summer mode: Shelved+Summer ✅, Shelved+Winter ✅, Boxed+Summer ✅, Boxed+Winter ❌
- Winter mode: Shelved+Winter ✅, Boxed+Winter ✅, Shelved+Summer ❌, Boxed+Summer ❌
- Casual occasion → Casual + Office sneakers; Office → Office only; Workout/Vacation/Beater/Special Occasions not yet included in picker.

**Weather** — injected into every template via `inject_weather()` context processor. Calls Open-Meteo (Amsterdam, no API key). Returns `None` on failure; templates handle it gracefully.

## Design system

- Colors: white background, Nike Orange `#ff6200` for accents
- Fonts: Bebas Neue (headings), DM Sans (body) — loaded from Google Fonts in `base.html`
- Framework: Bootstrap 5 via CDN
- Card hover: dark overlay + orange border

## Active TODOs

1. ~~Add shoe size to the data model (values: 44.5 or 45)~~ ✅
2. ~~Expand occasion tiers: Special Occasions / Office / Casual / Workout / Vacation / Beater (replacing previous Casual / Office / Workout)~~ ✅
3. ~~Change colour for the labels on the homepage~~ ✅
4. Workout occasion support in the What to Wear? picker
5. Better sneaker outline SVG
6. ~~Re-frame sneaker images in the editor (image positioning was migrated from pixels to percentages)~~ ✅
7. Add more pictures on the detail page: profile and top view images
8. ~~Brands should be a predefined list of options (dropdown) so a filter tag can be generated per brand~~ ✅
9. Add more filter tags on the homepage for more specific search (e.g. by occasion, season, brand)
10. Add sneaker search: a small search icon that expands into a search field on click
11. Mobile pinch-to-zoom in the image editor
12. Add brand logo to homepage cards and remove brand text
