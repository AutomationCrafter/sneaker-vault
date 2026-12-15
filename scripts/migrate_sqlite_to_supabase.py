"""One-off: turn sneakers.db into INSERT statements for Supabase sv_sneakers.

Usage:
    python scripts/migrate_sqlite_to_supabase.py path/to/sneakers.db <auth-user-uuid> > migrate.sql

Paste the output into the Supabase SQL editor (or run it via the Supabase MCP).
The SQLite id is dropped; Supabase assigns new ids. image_zoom / image_x / image_y
are already percentages, so framing carries over unchanged.
"""
import sqlite3
import sys
import uuid

COLUMNS = ['brand', 'model_name', 'nickname', 'colorway', 'image_url', 'season',
           'storage_place', 'occasion', 'size', 'image_zoom', 'image_x', 'image_y', 'created_at']


def lit(v):
    if v is None:
        return 'null'
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def main():
    db_path, user_id = sys.argv[1], str(uuid.UUID(sys.argv[2]))
    db = sqlite3.connect(db_path)
    db.row_factory = sqlite3.Row
    rows = db.execute('SELECT * FROM sneakers ORDER BY id').fetchall()
    values = []
    for r in rows:
        d = dict(r)
        d['image_zoom'] = d.get('image_zoom') if d.get('image_zoom') is not None else 1.0
        d['image_x'] = d.get('image_x') or 0.0
        d['image_y'] = d.get('image_y') or 0.0
        # SQLite CURRENT_TIMESTAMP is UTC without a zone
        d['created_at'] = (d['created_at'] + '+00') if d.get('created_at') else None
        vals = [lit(d.get(c)) for c in COLUMNS]
        vals[-1] = f"coalesce({vals[-1]}::timestamptz, now())"
        values.append(f"  ('{user_id}', " + ', '.join(vals) + ')')
    print('insert into public.sv_sneakers (user_id, ' + ', '.join(COLUMNS) + ') values')
    print(',\n'.join(values) + ';')
    print(f'-- {len(rows)} rows from {db_path}')


if __name__ == '__main__':
    main()
