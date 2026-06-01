import sqlite3
from flask import g
import os

DATABASE = os.path.join(os.path.dirname(__file__), 'sneakers.db')

def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row
    return db

def init_db():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row
    db.execute('''
        CREATE TABLE IF NOT EXISTS sneakers (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            brand         TEXT NOT NULL,
            model_name    TEXT NOT NULL,
            nickname      TEXT,
            colorway      TEXT,
            image_url     TEXT,
            season        TEXT CHECK(season IN ('Summer', 'Winter')),
            storage_place TEXT,
            occasion      TEXT CHECK(occasion IN ('Casual', 'Office', 'Workout')),
            created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    db.commit()

    # Migrate: add image positioning columns if they don't exist
    existing = [row[1] for row in db.execute("PRAGMA table_info(sneakers)").fetchall()]
    if 'image_zoom' not in existing:
        db.execute("ALTER TABLE sneakers ADD COLUMN image_zoom REAL DEFAULT 1.0")
    if 'image_x' not in existing:
        db.execute("ALTER TABLE sneakers ADD COLUMN image_x REAL DEFAULT 0.0")
    if 'image_y' not in existing:
        db.execute("ALTER TABLE sneakers ADD COLUMN image_y REAL DEFAULT 0.0")

    if 'size' not in existing:
        db.execute("ALTER TABLE sneakers ADD COLUMN size TEXT")

    # Migrate: reset pixel-based offsets to 0 for percentage-based positioning
    db.execute("UPDATE sneakers SET image_x = 0.0, image_y = 0.0 WHERE ABS(image_x) > 1.0 OR ABS(image_y) > 1.0")
    db.commit()
    db.close()
