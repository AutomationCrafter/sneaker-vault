# Sneaker Vault migratieplan

Dec 10, 2026 · @Michel Lalmohamed

## Doel

Sneaker Vault gaat van Flask + SQLite op een eigen server naar een statische frontend op GitHub Pages met de data in Supabase. Dat is hetzelfde patroon als money-map.

- **Waarom:** geen server, Docker of tunnel meer om te beheren, overal bereikbaar, en een echte login via Supabase Auth.
- **Waar:** het bestaande Supabase-project `filmavond` (ref `gmxhporxvtgiagboaccf`, eu-central-1), waar money-map ook in staat. Geen derde gratis project.
- **Voorvoegsel:** alle vault-tabellen krijgen `sv_`, naast `hb_` van money-map en de filmavond-tabellen. Er bestaat al een `watchlist`-tabel, dus een prefix is nodig.
- **Wanneer:** nu, met ongeveer 10 paren in de database is de datamigratie triviaal.
- **Buiten scope:** de wishlist met prijzen. Die komt na de migratie.

## Huidige status

De app werkt lokaal op de Mac en staat in een private GitHub-repo. Wijzigingen die later in Claude Code zijn gedaan, staan mogelijk niet in deze lijst: de repo en `CLAUDE.md` zijn leidend.

| Onderdeel | Huidige implementatie |
| --- | --- |
| Backend | Flask (`app.py`), routes voor pagina's en REST API |
| Database | SQLite `sneakers.db`, migraties in `database.py`, staat in de repo |
| Frontend | Jinja2-templates, Bootstrap 5 via CDN, vanilla JS, `static/style.css` |
| Overzicht | Infinite scroll (12 per batch), random volgorde, filters Shelves/Boxes en merk (Jordan/Nike/Other) |
| Merklogo's | Nike via Simple Icons CDN, Jordan Jumpman-SVG in `static/logos/` met rode CSS-filter |
| Detail/bewerken | Detailpagina, formulier toevoegen en bewerken, verwijderen |
| Image-editor | Slepen en zoomen, outline-overlay met flip, live kaartvoorbeeld, positie in procenten |
| Picker | "What to wear?"-paneel met carousel van 5, seizoen- en occasionfilter |
| Weer | Open-Meteo voor Amsterdam, opgehaald door Flask |
| Hosting | Niet live. Domein `sneakervault.site` gekocht via Cloudflare, tunnel niet opgezet |

Openstaande punten die de migratie oplost of raakt:

- Geen login: wie de URL heeft, kan sneakers wijzigen of verwijderen.
- Deploy naar de Pi (Python-container in Portainer) was half af en is niet meer nodig.
- De Pi wordt vervangen door de N150 mini-pc, dus self-hosting zou toch verhuizen.
- De outline-SVG klopt nog niet en de editor werkt niet met touch.

## Doelarchitectuur

De site wordt een set statische bestanden die rechtstreeks met Supabase praten. Flask, SQLite, Docker en de tunnel vervallen.

*Diagram: De browser praat direct met Supabase, er draait geen eigen server meer (doelarchitectuur · browser, Supabase en externe diensten)*

De browser haalt de bestanden op bij de hosting en praat daarna zelf met Supabase, Open-Meteo en de beeldhosts. Het gestippelde blok komt pas met de wishlist.

### Hosting: GitHub Pages

De repo wordt publiek en de site draait op GitHub Pages, net als money-map, met `sneakervault.site` als eigen domein. Voordat de repo publiek wordt:

- **`sneakers.db` uit de geschiedenis halen.** Verwijderen in een nieuwe commit is niet genoeg: de oude versies blijven zichtbaar. Met `git filter-repo --path sneakers.db --invert-paths` verdwijnt het bestand uit alle commits; daarna force-pushen.
- **De geschiedenis controleren op geheimen:** geen service role key, wachtwoorden of tokens. De Supabase publishable key mag wel zichtbaar zijn.
- **Domein koppelen:** een `CNAME`-bestand met `sneakervault.site` in de repo, en in Cloudflare DNS vier A-records naar GitHub Pages (185.199.108.153, .109.153, .110.153 en .111.153). Zet de Cloudflare-proxy uit (alleen DNS), zodat GitHub het HTTPS-certificaat kan uitgeven.

In een publieke repo zijn de Supabase-URL en de publishable key leesbaar. Dat is bij money-map ook zo en veilig zolang RLS op elke tabel aan staat. In het filmavond-project staat RLS op alle bestaande publieke tabellen aan, en `sv_sneakers` krijgt het vanaf het begin.

## Datamodel in Supabase

Eén tabel `sv_sneakers` vervangt de SQLite-tabel. Alleen de ingelogde eigenaar mag lezen en schrijven, afgedwongen met Row Level Security.

```sql
create table public.sv_sneakers (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brand         text not null,
  model_name    text not null,
  nickname      text,
  colorway      text,
  size          text,
  image_url     text,
  season        text check (season in ('Summer', 'Winter')),
  storage_place text check (storage_place in ('Shelves', 'Boxes')),
  occasion      text check (occasion in ('Special Occasions', 'Office', 'Casual', 'Workout', 'Vacation', 'Beater')),
  image_zoom    numeric not null default 1.0,
  image_x       numeric not null default 0,   -- procent van kaartbreedte
  image_y       numeric not null default 0,   -- procent van kaarthoogte
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index sv_sneakers_user_id_idx on public.sv_sneakers (user_id);

alter table public.sv_sneakers enable row level security;

create policy "sv_sneakers eigenaar leest" on public.sv_sneakers
  for select to authenticated using (user_id = auth.uid());
create policy "sv_sneakers eigenaar voegt toe" on public.sv_sneakers
  for insert to authenticated with check (user_id = auth.uid());
create policy "sv_sneakers eigenaar wijzigt" on public.sv_sneakers
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "sv_sneakers eigenaar verwijdert" on public.sv_sneakers
  for delete to authenticated using (user_id = auth.uid());
```

Aandachtspunten:

- **Occasion:** de lijst volgt de zes tiers uit Claude Code. `Een sneaker heeft één occasion; dat is gecontroleerd in de repo.`
- **Merk:** vrij tekstveld, zodat later Adidas of New Balance kunnen zonder migratie. Het filter Jordan/Nike/Other blijft in de frontend.
- **Login:** dezelfde Supabase Auth-gebruiker als money-map. Er is al één gebruiker in het project.
- **Geen API-sleutels in de repo behalve de publishable key.** Die mag publiek zijn omdat RLS de data afschermt. De service role key komt nooit in de frontend.

## Functionaliteit die mee moet

De logica verandert niet, alleen waar hij draait: alles gebeurt straks in de browser.

### What to wear?-picker

Uitgesloten op basis van de seizoensschakelaar:

| Schakelaar | Uitgesloten |
| --- | --- |
| Summer | Boxes + Winter |
| Winter | Alles met seizoen Summer, ook op de plank |

Occasion-filter: bij Casual komen Casual en Office in aanmerking, bij Office alleen Office. De carousel toont 5 kaarten, de middelste is de keuze, met een Spin-knop. Workout en de nieuwe tiers zitten nog niet in de picker.

### Tagkleuren

| Tag | Achtergrond | Tekst | Rand |
| --- | --- | --- | --- |
| Summer | `#fffde7` | `#f57f17` | `#ffe082` |
| Winter | `#e3f2fd` | `#1565c0` | `#90caf9` |
| Casual | `#fdefd4` | `#7c4f1e` | `#d4a96a` |
| Office | `#e8edf6` | `#0d2b6b` | `#7890c8` |
| Workout | `#f1ffe0` | `#4caf00` | `#76ff03` |
| Vacation | `#ffee58` | `#f57f00` | `#fbc02d` |
| Special Occasions | `#fffbeb` | `#b45309` | `#fcd34d` |
| Beater | `#f5f5f5` | `#616161` | `#bdbdbd` |

### Image-positionering

Op kaart en in de editor: `translate(calc(-50% + X%), calc(-50% + Y%)) scale(zoom)`, met de afbeelding absoluut gecentreerd in een vak van 4:3 met witte achtergrond. In de editor wordt een sleepbeweging omgerekend naar een percentage van de canvasgrootte. De outline-SVG (`sneaker-outline.svg`) en de flip-knop gaan mee zoals ze zijn.

### Overzicht en volgorde

Haal alle sneakers in één query op, schud ze in de browser en toon ze per 12 met infinite scroll. Bij 100 tot 200 paren is dat één klein verzoek. Dit lost ook een bug op: de huidige `ORDER BY RANDOM()` met `OFFSET` schudt elke batch opnieuw, waardoor paren dubbel kunnen verschijnen of ontbreken.

### Weer

Open-Meteo rechtstreeks vanuit de browser aanroepen, Amsterdam (52.3676, 4.9041), met dezelfde vertaling van weercode naar icoon en omschrijving.

### Huisstijl

Wit met Nike-oranje `#ff6200`, Bebas Neue voor koppen en DM Sans voor tekst, het 👟-favicon, de merklogo's en de bestaande `style.css`.

## Migratiestappen

Alles gebeurt op een aparte branch `supabase-migratie`, zodat de Flask-versie blijft werken tot de nieuwe versie klaar is.

1. **Database aanmaken.** Voer de SQL uit het datamodel uit in het `filmavond`-project, via de Supabase-koppeling in Claude Code of de SQL-editor. Controleer daarna met de Supabase-advisors of RLS goed staat.
2. **Auth instellen.** Voeg `https://sneakervault.site` en `http://localhost:5500` toe aan de toegestane redirect-URL's. Log in met hetzelfde account als money-map.
3. **Statische structuur opzetten.** Losse HTML-pagina's met parameters, geen build-stap:
   - `index.html` (overzicht, filters, picker, weer)
   - `sneaker.html?id=` (detail)
   - `edit.html?id=` en `add.html` (formulieren, image-editor)
   - `login.html`
   - `js/supabase.js` (client met publishable key), `js/auth.js` (sessie-check, doorsturen naar login), `js/cards.js` (kaart- en tagweergave, gedeeld), `js/picker.js`, `js/weather.js`, `js/editor.js`
   - `static/` blijft: `style.css`, `sneaker-outline.svg`, `logos/`
4. **Supabase-client laden** via de CDN (`@supabase/supabase-js` v2 als ES-module), zonder npm.
5. **Templates omzetten.** Elke Jinja-template wordt een HTML-pagina die zijn data ophaalt met supabase-js en de bestaande markup en CSS-classes hergebruikt.
6. **Data overzetten.** Zie de volgende sectie.
7. **Testen.** Lokaal met een simpele statische server. Controleer: inloggen, toevoegen, bewerken, verwijderen, image-editor, filters, picker, weer, en dat uitgelogd geen data zichtbaar is.
8. **Deployen en domein koppelen.** GitHub Pages vanaf main, met sneakervault.site als eigen domein. Zie Hosting bij de doelarchitectuur.
9. **Opruimen.** Verwijder `app.py`, `database.py`, `requirements.txt`, `Dockerfile`, de Jinja-templates en `sneakers.db`. Werk `CLAUDE.md` bij naar de nieuwe architectuur. Merge de branch.

## Data overzetten

Met ongeveer 10 paren is een eenmalig script genoeg. Er is geen synchronisatie nodig.

1. Lees alle rijen uit `sneakers.db` met een kort Python-script.
2. Genereer daaruit `insert`-statements voor `sv_sneakers`, met `user_id` gelijk aan het id van de bestaande Auth-gebruiker. Laat `id` weg, Supabase maakt nieuwe id's.
3. Neem `image_zoom`, `image_x` en `image_y` over. Die staan al in procenten, dus de framing blijft gelijk.
4. Controleer het aantal rijen in Supabase tegen SQLite, en open een paar kaarten om de framing te vergelijken.
5. Bewaar een kopie van `sneakers.db` buiten de repo voordat je hem verwijdert, als back-up.

Vanaf dat moment is Supabase de enige bron. De back-up regelt Supabase, maar een periodieke export als CSV kan geen kwaad.

## Na de migratie

De wishlist is het eerste nieuwe onderdeel en past direct in dit patroon.

- **Wishlist, handmatig:** tabel `sv_wishlist` met merk, model, colorway, maat, afbeelding, doelprijs, en per winkel een link en de laatst geziene prijs. Prijzen voer je eerst zelf in; een prijs onder de doelprijs wordt groen gemarkeerd.
- **Wishlist, automatisch:** zodra Daisycon of een ander affiliate-netwerk je goedkeurt, haalt een Supabase Edge Function de productfeed op. `pg_cron` draait die dagelijks en stuurt een mail als een prijs onder je doelprijs zakt. De feed-sleutel staat in Supabase Vault, nooit in de frontend.
- **Picker uitbreiden** met de nieuwe tiers (Workout, Vacation, Special Occasions, Beater), en bepalen welke onder Casual vallen.
- **Image-editor:** touch-ondersteuning (slepen en pinch-zoom) en een betere outline.
- **Sneaker-API** voor automatisch invullen van het toevoegformulier, als je daar later toegang toe krijgt.

## Prompt voor Claude Code

Plak dit in Claude Code, met dit document als bijlage of als `MIGRATION.md` in de repo.

```markdown
Lees MIGRATION.md en CLAUDE.md. We migreren Sneaker Vault van Flask + SQLite naar een statische site (HTML/CSS/vanilla JS, geen build-stap) met Supabase als database en login.

Werk op een nieuwe branch `supabase-migratie` en voer de stappen uit MIGRATION.md uit:
1. Maak tabel sv_sneakers met RLS aan in het Supabase-project `filmavond` (ref gmxhporxvtgiagboaccf). Raak bestaande tabellen (hb_*, movies, watchlist e.d.) niet aan.
2. Zet de pagina's om naar losse HTML-pagina's met supabase-js v2 via CDN, en hergebruik de bestaande CSS-classes, tagkleuren, picker-logica en image-positionering exact.
3. Schrijf een eenmalig script dat sneakers.db overzet naar sv_sneakers.
4. Laat me lokaal testen voordat je Flask en sneakers.db verwijdert.

Repo: AutomationCrafter/sneaker-vault. De code is gewijzigd sinds deze notities: lees de huidige app.py, database.py en templates en neem alles over wat er nu in zit, ook de kolom size.
Gebruik alleen de publishable key in de frontend, nooit de service role key.
Werk CLAUDE.md bij naar de nieuwe architectuur als laatste stap.
De repo wordt publiek: haal sneakers.db met git filter-repo uit de hele geschiedenis, controleer de geschiedenis op geheimen, en zet GitHub Pages op met sneakervault.site als custom domain.
```
