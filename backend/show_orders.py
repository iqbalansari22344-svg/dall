"""Prints all orders and newsletter subscribers saved in the database:  python show_orders.py"""
import json, os, sqlite3
con = sqlite3.connect(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'urban_bags.db'))
print('=== ORDERS ===')
for id_, name, phone, addr, items, total, status, at in con.execute('SELECT id,name,phone,address,items,total_pkr,status,created_at FROM orders ORDER BY id DESC'):
    print(f'#{id_} | {at} | {name} | {phone} | {addr} | Rs {total} | {status}')
    for it in json.loads(items): print(f"     - {it['name']} x {it['qty']}")
print('=== SUBSCRIBERS ===')
for (e,) in con.execute('SELECT email FROM subscribers'): print(e)
