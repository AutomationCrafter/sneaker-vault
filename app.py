from flask import Flask, render_template, request, redirect, url_for, jsonify
from database import init_db, get_db
import requests as http_requests

app = Flask(__name__)

# Initialize the database on startup
with app.app_context():
    init_db()

# --------------------
# Weather Helper
# --------------------

def get_amsterdam_weather():
    try:
        url = (
            "https://api.open-meteo.com/v1/forecast"
            "?latitude=52.3676&longitude=4.9041"
            "&current=temperature_2m,precipitation_probability,weathercode"
            "&timezone=Europe/Amsterdam"
        )
        r = http_requests.get(url, timeout=5)
        data = r.json()
        current = data['current']

        code = current['weathercode']
        if code == 0:
            condition = 'Sunny'
            icon = '☀️'
        elif code in [1, 2, 3]:
            condition = 'Cloudy'
            icon = '⛅'
        elif code in [45, 48]:
            condition = 'Foggy'
            icon = '🌫️'
        elif code in [51, 53, 55, 61, 63, 65, 80, 81, 82]:
            condition = 'Rainy'
            icon = '🌧️'
        elif code in [71, 73, 75, 77, 85, 86]:
            condition = 'Snowy'
            icon = '❄️'
        elif code in [95, 96, 99]:
            condition = 'Stormy'
            icon = '⛈️'
        else:
            condition = 'Cloudy'
            icon = '🌤️'

        return {
            'temp': round(current['temperature_2m']),
            'rain': current['precipitation_probability'],
            'condition': condition,
            'icon': icon,
        }
    except Exception:
        return None


# --------------------
# Template Context
# --------------------

@app.context_processor
def inject_weather():
    return {'weather': get_amsterdam_weather()}

# --------------------
# Website Routes
# --------------------

PAGE_SIZE = 12
BRANDS = ['Jordan', 'Nike', 'Adidas', 'Puma', 'Reebok', 'Other']

@app.route('/')
def index():
    db = get_db()
    sneakers = db.execute('SELECT * FROM sneakers ORDER BY RANDOM() LIMIT ?', (PAGE_SIZE,)).fetchall()
    total = db.execute('SELECT COUNT(*) FROM sneakers').fetchone()[0]
    brands = [r[0] for r in db.execute(
        'SELECT DISTINCT brand FROM sneakers WHERE brand IS NOT NULL ORDER BY brand'
    ).fetchall()]
    return render_template('index.html', sneakers=sneakers, total=total, page_size=PAGE_SIZE, brands=brands)

@app.route('/sneaker/<int:sneaker_id>')
def detail(sneaker_id):
    db = get_db()
    sneaker = db.execute('SELECT * FROM sneakers WHERE id = ?', (sneaker_id,)).fetchone()
    if sneaker is None:
        return redirect(url_for('index'))
    return render_template('detail.html', sneaker=sneaker)

@app.route('/shelves')
def shelves():
    db = get_db()
    sneakers = db.execute("SELECT * FROM sneakers WHERE storage_place = 'Shelves' ORDER BY brand, model_name").fetchall()
    return render_template('shelves.html', sneakers=sneakers)

@app.route('/boxes')
def boxes():
    db = get_db()
    sneakers = db.execute("SELECT * FROM sneakers WHERE storage_place = 'Boxes' ORDER BY brand, model_name").fetchall()
    return render_template('boxes.html', sneakers=sneakers)


@app.route('/add', methods=['GET', 'POST'])
def add():
    if request.method == 'POST':
        db = get_db()
        db.execute(
            '''INSERT INTO sneakers (brand, model_name, nickname, colorway, image_url, season, storage_place, occasion, size)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
            (
                request.form['brand'],
                request.form['model_name'],
                request.form['nickname'],
                request.form['colorway'],
                request.form['image_url'],
                request.form['season'],
                request.form['storage_place'],
                request.form['occasion'],
                request.form.get('size') or None,
            )
        )
        db.commit()
        return redirect(url_for('index'))
    return render_template('add.html', brands=BRANDS)

@app.route('/edit/<int:sneaker_id>', methods=['GET', 'POST'])
def edit(sneaker_id):
    db = get_db()
    sneaker = db.execute('SELECT * FROM sneakers WHERE id = ?', (sneaker_id,)).fetchone()
    if sneaker is None:
        return redirect(url_for('index'))
    if request.method == 'POST':
        db.execute(
            '''UPDATE sneakers SET brand=?, model_name=?, nickname=?, colorway=?, image_url=?,
               season=?, storage_place=?, occasion=?, size=?, image_zoom=?, image_x=?, image_y=?
               WHERE id=?''',
            (
                request.form['brand'],
                request.form['model_name'],
                request.form['nickname'],
                request.form['colorway'],
                request.form['image_url'],
                request.form['season'],
                request.form['storage_place'],
                request.form['occasion'],
                request.form.get('size') or None,
                float(request.form.get('image_zoom', 1.0)),
                float(request.form.get('image_x', 0.0)),
                float(request.form.get('image_y', 0.0)),
                sneaker_id
            )
        )
        db.commit()
        return redirect(url_for('detail', sneaker_id=sneaker_id))
    return render_template('edit.html', sneaker=sneaker, brands=BRANDS)

@app.route('/delete/<int:sneaker_id>', methods=['POST'])
def delete(sneaker_id):
    db = get_db()
    db.execute('DELETE FROM sneakers WHERE id = ?', (sneaker_id,))
    db.commit()
    return redirect(url_for('index'))

# --------------------
# API Routes
# --------------------

@app.route('/api/sneakers', methods=['GET'])
def api_get_sneakers():
    db = get_db()
    offset = request.args.get('offset', 0, type=int)
    limit = request.args.get('limit', PAGE_SIZE, type=int)
    filter_storage = request.args.get('storage', None)
    filter_brand = request.args.get('brand', None)

    conditions, params = [], []
    if filter_storage:
        conditions.append('storage_place = ?')
        params.append(filter_storage)
    if filter_brand:
        conditions.append('brand = ?')
        params.append(filter_brand)

    where = ('WHERE ' + ' AND '.join(conditions)) if conditions else ''
    sneakers = db.execute(
        f'SELECT * FROM sneakers {where} ORDER BY RANDOM() LIMIT ? OFFSET ?',
        params + [limit, offset]
    ).fetchall()

    return jsonify([dict(s) for s in sneakers])

@app.route('/api/sneakers/<int:sneaker_id>', methods=['GET'])
def api_get_sneaker(sneaker_id):
    db = get_db()
    sneaker = db.execute('SELECT * FROM sneakers WHERE id = ?', (sneaker_id,)).fetchone()
    if sneaker is None:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(dict(sneaker))

@app.route('/api/sneakers', methods=['POST'])
def api_add_sneaker():
    data = request.get_json()
    db = get_db()
    cursor = db.execute(
        '''INSERT INTO sneakers (brand, model_name, nickname, colorway, image_url, season, storage_place, occasion, size)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            data.get('brand'),
            data.get('model_name'),
            data.get('nickname'),
            data.get('colorway'),
            data.get('image_url'),
            data.get('season'),
            data.get('storage_place'),
            data.get('occasion'),
            data.get('size'),
        )
    )
    db.commit()
    return jsonify({'id': cursor.lastrowid}), 201

@app.route('/api/sneakers/<int:sneaker_id>', methods=['PUT'])
def api_update_sneaker(sneaker_id):
    data = request.get_json()
    db = get_db()
    db.execute(
        '''UPDATE sneakers SET brand=?, model_name=?, nickname=?, colorway=?, image_url=?, season=?, storage_place=?, occasion=?, size=?
           WHERE id=?''',
        (
            data.get('brand'),
            data.get('model_name'),
            data.get('nickname'),
            data.get('colorway'),
            data.get('image_url'),
            data.get('season'),
            data.get('storage_place'),
            data.get('occasion'),
            data.get('size'),
            sneaker_id
        )
    )
    db.commit()
    return jsonify({'success': True})

@app.route('/api/sneakers/<int:sneaker_id>', methods=['DELETE'])
def api_delete_sneaker(sneaker_id):
    db = get_db()
    db.execute('DELETE FROM sneakers WHERE id = ?', (sneaker_id,))
    db.commit()
    return jsonify({'success': True})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
