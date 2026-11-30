import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import Icon from './Icon';
import Menu from './Menu';
import { money, downloadCsv } from './utils';

export default function Reports({ notify, version }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/products')
      .then(setProducts)
      .catch((e) => notify(e.message, 'error'))
      .finally(() => setLoading(false));
 }, [notify, version]);

  const d = useMemo(() => {
    const rows = products.map((p) => ({ ...p, value: Number(p.price) * p.stock }));
    const total = rows.reduce((s, r) => s + r.value, 0);
    const byCat = {};
    rows.forEach((r) => {
      const n = r.Category ? r.Category.name : 'Uncategorized';
      byCat[n] = (byCat[n] || 0) + r.value;
    });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    return {
      rows,
      total,
      cats,
      max: Math.max(1, ...cats.map((c) => c[1])),
      top: [...rows].sort((a, b) => b.value - a.value).slice(0, 5),
      avg: rows.length ? rows.reduce((s, r) => s + Number(r.price), 0) / rows.length : 0,
    };
  }, [products]);

  const exportProducts = () =>
    downloadCsv('inventory-report.csv', [
      ['Name', 'Category', 'Price', 'Stock', 'Value'],
      ...d.rows.map((r) => [r.name, r.Category ? r.Category.name : '', r.price, r.stock, r.value.toFixed(2)]),
    ]);

  const exportCategories = () =>
    downloadCsv('value-by-category.csv', [['Category', 'Value'], ...d.cats.map(([n, v]) => [n, v.toFixed(2)])]);

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Reports</h2>
          <p>Where your inventory value sits.</p>
        </div>
        <div className="ph-actions">
          <button className="btn ghost" onClick={exportProducts}><Icon name="download" size={16} /> Export report</button>
        </div>
      </div>

      <div className="mini-grid">
        <div className="mini"><small>Inventory value</small><strong>{money.format(d.total)}</strong></div>
        <div className="mini"><small>Average price</small><strong>{money.format(d.avg)}</strong></div>
        <div className="mini"><small>Products</small><strong>{products.length}</strong></div>
        <div className="mini"><small>Categories with stock</small><strong>{d.cats.length}</strong></div>
      </div>

      <div className="grid2">
        <div className="panel">
          <div className="panel-head">
            <div><h3>Value by category</h3><p>Price x units on hand</p></div>
            <Menu items={[{ label: 'Export CSV', icon: 'download', onClick: exportCategories }]} />
          </div>
          <div className="panel-body">
            {d.cats.map(([name, value]) => (
              <div className="bar-row wide" key={name}>
                <span>{name}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(value / d.max) * 100}%` }} /></div>
                <strong>{money.format(value)}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div><h3>Top 5 by value</h3><p>Your most valuable stock</p></div>
            <Menu items={[{ label: 'Export CSV', icon: 'download', onClick: exportProducts }]} />
          </div>
          <div className="panel-body">
            <ul className="list">
              {d.top.map((r, i) => (
                <li key={r.id}>
                  <span><b className="rank">{i + 1}</b> {r.name}</span>
                  <strong>{money.format(r.value)}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}