import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import Icon from './Icon';
import Menu from './Menu';
import { stockState, downloadCsv } from './utils';

export default function LowStock({ user, notify, version }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restock, setRestock] = useState(null);
  const [qty, setQty] = useState('10');
  const isAdmin = user.role === 'admin';

  async function load() {
    try {
      setProducts(await api('/products'));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

   useEffect(() => { load(); }, [version]);

  const rows = useMemo(
    () => products.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock),
    [products]
  );
  const out = rows.filter((p) => p.stock === 0).length;

  async function doRestock(e) {
    e.preventDefault();
    const p = restock;
    try {
      await api(`/products/${p.id}`, {
        method: 'PUT',
        body: { name: p.name, price: Number(p.price), stock: p.stock + Number(qty), CategoryId: p.CategoryId },
      });
      notify(`Restocked ${p.name}`);
      setRestock(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function exportCsv() {
    downloadCsv('low-stock.csv', [
      ['Name', 'Category', 'Stock'],
      ...rows.map((p) => [p.name, p.Category ? p.Category.name : '', p.stock]),
    ]);
  }

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Low stock</h2>
          <p>Products that need to be restocked soon.</p>
        </div>
        <div className="ph-actions">
          <button className="btn ghost" onClick={exportCsv}><Icon name="download" size={16} /> Export CSV</button>
        </div>
      </div>

      <div className="mini-grid three">
        <div className="mini"><small>Need attention</small><strong>{rows.length}</strong></div>
        <div className="mini"><small>Out of stock</small><strong>{out}</strong></div>
        <div className="mini"><small>Low stock</small><strong>{rows.length - out}</strong></div>
      </div>

      <div className="panel">
        {rows.length === 0 ? (
          <div className="empty">Everything is well stocked. Nice work!</div>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Product</th><th>Category</th><th style={{ width: 220 }}>Level</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const s = stockState(p.stock);
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.Category ? p.Category.name : '-'}</td>
                      <td>
                        <div className="prog"><i className={s.cls} style={{ width: `${Math.max(4, (p.stock / 10) * 100)}%` }} /></div>
                        <span className="cell-sub">{p.stock} of 10 minimum</span>
                      </td>
                      <td><span className={`pill ${s.cls}`}>{s.label}</span></td>
                      <td className="td-actions">
                        {isAdmin && (
                          <Menu items={[{ label: 'Restock', icon: 'plus', onClick: () => { setQty('10'); setRestock(p); } }]} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {restock && (
        <div className="overlay" onClick={() => setRestock(null)}>
          <form className="modal" onSubmit={doRestock} onClick={(e) => e.stopPropagation()}>
            <h3>Restock "{restock.name}"</h3>
            <label>
              Units to add
              <input type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} required />
            </label>
            <p className="muted">New stock will be {restock.stock + Number(qty || 0)} units.</p>
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setRestock(null)}>Cancel</button>
              <button className="btn">Restock</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}