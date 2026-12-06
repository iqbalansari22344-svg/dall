"""Urban Bags backend (Flask + SQLite).

Run:   pip install -r requirements.txt
       python app.py
Open:  http://127.0.0.1:5000   (this also serves the ../frontend folder)
"""
import json, os, re, sqlite3
from flask import Flask, jsonify, request, send_from_directory, g
from seed_data import PRODUCTS

BASE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.join(BASE, '..', 'frontend')
DB_PATH = os.path.join(BASE, 'urban_bags.db')

app = Flask(__name__, static_folder=None)

SCHEMA = """
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, cat TEXT NOT NULL, pkr INTEGER NOT NULL, usd INTEGER NOT NULL,
  rating REAL, tag TEXT, use TEXT, style TEXT, img TEXT NOT NULL, fits INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS subscribers(
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL,
  items TEXT NOT NULL, total_pkr INTEGER NOT NULL, status TEXT DEFAULT 'new', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
"""

def db():
    if 'db' not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(_):
    d = g.pop('db', None)
    if d: d.close()

def init_db():
    con = sqlite3.connect(DB_PATH)
    con.executescript(SCHEMA)
    if con.execute('SELECT COUNT(*) FROM products').fetchone()[0] == 0:
        con.executemany('INSERT INTO products(id,name,cat,pkr,usd,rating,tag,use,style,img,fits) VALUES(?,?,?,?,?,?,?,?,?,?,?)', PRODUCTS)
    con.commit(); con.close()

@app.after_request
def cors(resp):  # lets the frontend call this API even if it is hosted elsewhere (e.g. Vercel)
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    resp.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    return resp

@app.route('/api/<path:_>', methods=['OPTIONS'])
def preflight(_): return ('', 204)

def product_json(r):
    # same shape that frontend/script.js uses
    return {'id': r['id'], 'name': r['name'], 'cat': r['cat'], 'pkr': r['pkr'], 'usd': r['usd'], 'rating': r['rating'],
            'tags': [r['tag']], 'img': [r['img']], 'use': r['use'].split(','), 'style': r['style'], **({'fits': True} if r['fits'] else {})}

@app.get('/api/products')
def products():
    cat = request.args.get('cat')
    rows = db().execute('SELECT * FROM products' + (' WHERE cat=?' if cat else '') + ' ORDER BY id', (cat,) if cat else ()).fetchall()
    return jsonify([product_json(r) for r in rows])

@app.post('/api/subscribe')
def subscribe():
    email = ((request.get_json(silent=True) or {}).get('email') or '').strip().lower()
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email) or len(email) > 120:
        return jsonify(error='Please enter a valid email'), 400
    db().execute('INSERT OR IGNORE INTO subscribers(email) VALUES(?)', (email,)); db().commit()
    return jsonify(ok=True)

@app.post('/api/orders')
def create_order():
    d = request.get_json(silent=True) or {}
    name, phone, address = (str(d.get(k) or '').strip() for k in ('name', 'phone', 'address'))
    items = d.get('items') or []   # [{id, qty}]
    if not (name and phone and address and isinstance(items, list) and items):
        return jsonify(error='Name, phone, address and items are required'), 400
    total, lines = 0, []
    for it in items:   # price is always taken from the database, never from the browser
        row = db().execute('SELECT id,name,pkr FROM products WHERE id=?', (it.get('id'),)).fetchone()
        qty = int(it.get('qty') or 0)
        if not row or qty < 1 or qty > 50: return jsonify(error='Invalid item'), 400
        total += row['pkr'] * qty; lines.append({'id': row['id'], 'name': row['name'], 'qty': qty})
    cur = db().execute('INSERT INTO orders(name,phone,address,items,total_pkr) VALUES(?,?,?,?,?)', (name, phone, address, json.dumps(lines), total))
    db().commit()
    return jsonify(ok=True, order_id=cur.lastrowid, total_pkr=total), 201

# ---- serve the website (frontend folder) ----
@app.get('/')
def home(): return send_from_directory(FRONTEND, 'index.html')

@app.get('/<path:path>')
def static_files(path): return send_from_directory(FRONTEND, path)

init_db()
if __name__ == '__main__':
    app.run(host='127.0.0.1', port=int(os.environ.get('PORT', 5000)), debug=True)
