# 👟 Sneaker Vault

A personal sneaker collection tracker. Static HTML + vanilla JS on GitHub Pages ([sneakervault.site](https://sneakervault.site)), with data and login in Supabase.

## Run locally

```bash
python3 -m http.server 5500
```

Open http://localhost:5500 and sign in.

There is no build step and no backend: the pages load supabase-js from a CDN and talk to Supabase directly. Row Level Security limits all data to the signed-in owner, so the publishable key in `js/supabase.js` is safe to be public.

See `CLAUDE.md` for structure, schema and behaviour, and `MIGRATION.md` for the move from Flask + SQLite.
