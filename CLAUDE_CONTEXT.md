# Sneaker Vault — Project Summary for Claude Code

## Overview
A personal sneaker collection tracker built with Flask + SQLite, hosted locally on a Raspberry Pi. Currently in active development.

## Tech Stack
- **Backend:** Flask (Python)
- **Database:** SQLite via `database.py`
- **Frontend:** Jinja2 templates + Bootstrap 5 (CDN) + vanilla JS
- **Weather:** Open-Meteo API (no key needed), fixed to Amsterdam
- **Styling:** Custom CSS in `static/style.css`

## Project Structure
```
sneakers/
├── app.py              # All Flask routes (website + REST API)
├── database.py         # SQLite init + migration logic
├── requirements.txt    # flask, requests
├── sneakers.db         # SQLite database (auto-created)
├── templates/
│   ├── base.html       # Base layout, navbar, weather widget, What to wear? picker
│   ├── index.html      # Main collection page with infinite scroll + filter tabs
│   ├── detail.html     # Single sneaker detail page
│   ├── add.html        # Add sneaker form
│   ├── edit.html       # Edit sneaker form with image position editor
│   ├── shelves.html    # Shelved sneakers page
│   └── boxes.html      # Boxed sneakers page
└── static/
    ├── style.css        # All custom styles
    └── sneaker-outline.svg  # Sneaker silhouette overlay for image editor
```

## Database Schema
Table: `sneakers`
- `id` — primary key
- `brand` — text
- `model_name` — text
- `nickname` — text
- `colorway` — text
- `image_url` — URL to online image (no local image storage)
- `season` — 'Summer' or 'Winter'
- `storage_place` — 'Shelves' or 'Boxes'
- `occasion` — 'Casual', 'Office', or 'Workout'
- `image_zoom` — float, default 1.0
- `image_x` — float, percentage-based X offset, default 0.0
- `image_y` — float, percentage-based Y offset, default 0.0
- `created_at` — datetime

## REST API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sneakers?offset=0&limit=12&storage=Shelves` | Paginated sneakers |
| GET | `/api/sneakers/<id>` | Single sneaker |
| POST | `/api/sneakers` | Add sneaker |
| PUT | `/api/sneakers/<id>` | Update sneaker |
| DELETE | `/api/sneakers/<id>` | Delete sneaker |

## Key Features Built
1. **Collection overview** — infinite scroll (12 per batch), random order on each load
2. **Filter tabs** — All / Shelves / Boxes on main page
3. **Dedicated pages** — /shelves and /boxes
4. **Detail page** — full sneaker info with edit/delete
5. **Add/Edit forms** — all fields as dropdowns where appropriate
6. **Image framing editor** — drag + scroll to zoom, sneaker outline overlay, flip button, live card preview. Saves image_x, image_y (percentage-based), image_zoom to DB
7. **What to wear? picker** — slides up from bottom of page, Season toggle + Occasion toggle, carousel of 5 sneakers
8. **Weather widget** — navbar, Amsterdam, shows temp/condition/rain % via Open-Meteo
9. **Favicon** — 👟 emoji

## What to Wear? Picker Logic
Eligible sneakers based on season setting:
- **Summer:** Shelved+Summer ✅, Shelved+Winter ✅, Boxed+Summer ✅, Boxed+Winter ❌
- **Winter:** Shelved+Winter ✅, Boxed+Winter ✅, Shelved+Summer ❌, Boxed+Summer ❌

Occasion logic:
- **Casual** → shows Casual + Office sneakers
- **Office** → shows Office only
- Workout not included in picker yet

## Image Positioning
- Stored as **percentages** (not pixels) so framing is screen-size independent
- Applied via CSS transform: `translate(calc(-50% + X%), calc(-50% + Y%)) scale(zoom)`
- Editor canvas uses mouse drag converted to % of canvas size

## Design
- White + Nike Orange (`#ff6200`) theme
- Font: Bebas Neue (headings) + DM Sans (body)
- Bootstrap 5 for grid/layout
- Dark card hover effect with orange border

## Known TODOs / Next Steps
- Sneaker API integration (The Sneaker Database on RapidAPI) for auto-filling add form
- Better sneaker outline SVG for image editor
- Mobile touch support for image editor (pinch to zoom)
- Workout occasion in the picker
- Image positioning as percentages was recently switched — 6 sneakers need re-editing in the editor
