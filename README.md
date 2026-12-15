# 👟 Sneaker Vault

> **Migration in progress:** the app is moving to a static site (GitHub Pages) with Supabase for data and login. See `MIGRATION.md`.
>
> **Test the static version locally:**
> ```bash
> python3 -m http.server 5500
> ```
> Open http://localhost:5500 and sign in with the same Supabase account as money-map. Data lives in `sv_sneakers` in the `filmavond` Supabase project. The Flask files below stay until the static version is approved.

A personal sneaker collection tracker built with Flask + SQLite.

## Setup (Mac)

1. **Clone / download** this project folder.

2. **Create a virtual environment:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the app:**
   ```bash
   python app.py
   ```

5. **Open your browser** at: [http://localhost:5000](http://localhost:5000)

---

## Raspberry Pi (local network hosting)

Run the same steps above on your Pi. The app binds to `0.0.0.0:5000` so it's accessible from any device on your local network at:

```
http://<raspberry-pi-ip>:5000
```

---

## Project Structure

```
sneakers/
├── app.py          # Flask routes (website + API)
├── database.py     # SQLite setup
├── requirements.txt
├── sneakers.db     # Auto-created on first run
├── templates/
│   ├── base.html
│   ├── index.html  # Collection overview
│   ├── detail.html # Single sneaker
│   ├── add.html    # Add form
│   └── edit.html   # Edit form
└── static/
    └── style.css
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sneakers` | All sneakers |
| GET | `/api/sneakers/<id>` | Single sneaker |
| POST | `/api/sneakers` | Add sneaker |
| PUT | `/api/sneakers/<id>` | Update sneaker |
| DELETE | `/api/sneakers/<id>` | Delete sneaker |

### Example POST body
```json
{
  "brand": "Nike",
  "model_name": "Air Force 1",
  "nickname": "Triple White",
  "colorway": "White/White",
  "image_url": "https://...",
  "season": "Summer",
  "storage_place": "Shelf 1",
  "occasion": "Casual"
}
```
