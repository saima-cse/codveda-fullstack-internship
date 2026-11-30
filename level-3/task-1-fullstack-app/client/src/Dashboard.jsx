import { useEffect, useMemo, useState } from 'react';
import { api } from './api';

const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

const ICON = { created: '＋', updated: '✎', deleted: '✕', role: '☺' };

export default function Dashboard({ user, go, version }) {
  const [products, setProducts] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api('/products'), api('/activity')])
      .then(([p, a]) => { setProducts(p); setActivity(a); })
      .finally(() => setLoading(false));
  }, [version]);

  const stats = useMemo(() => {
    const out = products.filter((p) => p.stock === 0).length;
    const low = products.filter((p) => p.stock > 0 && p.stock < 10).length;
    return {
      count: products.length,
      units: products.reduce((s, p) => s + p.stock, 0),
      value: products.reduce((s, p) => s + Number(p.price) * p.stock, 0),
      out, low,
      ok: products.length - out - low,
    };
  }, [products]);

  // Products added per day, last 7 days
  const trend = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({ time: d.getTime(), label: d.toLocaleDateString('en-US', { weekday: 'short' }), count: 0 });
    }
    products.forEach((p) => {
      const c = new Date(p.createdAt);
      c.setHours(0, 0, 0, 0);
      const day = days.find((d) => d.time === c.getTime());
      if (day) day.count += 1;
    });
    return days;
  }, [products]);

  const byCategory = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const name = p.Category ? p.Category.name : 'Uncategorized';
      map[name] = (map[name] || 0) + p.stock;
    });
    const rows = Object.entries(map).sort((a, b) => b[1] - a[1]);
    return { rows, max: Math.max(1, ...rows.map((r) => r[1])) };
  }, [products]);

  if (loading) return <div className="spinner" />;

  // Line chart geometry
  const W = 560, H = 200, padX = 30, top = 24, bottom = 32;
  const maxCount = Math.max(1, ...trend.map((t) => t.count));
  const pts = trend.map((t, i) => ({
    ...t,
    x: padX + i * ((W - 2 * padX) / 6),
    y: top + (1 - t.count / maxCount) * (H - top - bottom),
  }));
  const line = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${padX},${H - bottom} ${line} ${W - padX},${H - bottom}`;

  // Donut geometry
  const total = Math.max(1, stats.count);
  const okPct = (stats.ok / total) * 100;
  const lowPct = (stats.low / total) * 100;
  const donut = `conic-gradient(#10b981 0 ${okPct}%, #f59e0b ${okPct}% ${okPct + lowPct}%, #ef4444 ${okPct + lowPct}% 100%)`;

  return (
    <div>
      <div className="page-head">
        <h2>Welcome back, {user.name}</h2>
        <p>Here is how your inventory is doing.</p>
      </div>

      <div className="kpis">
        <div className="kpi blue"><span>Total products</span><strong>{stats.count}</strong></div>
        <div className="kpi green"><span>Units in stock</span><strong>{stats.units}</strong></div>
        <div className="kpi amber"><span>Inventory value</span><strong>{money.format(stats.value)}</strong></div>
        <div className="kpi pink"><span>Need attention</span><strong>{stats.low + stats.out}</strong></div>
      </div>

      <div className="grid2">
        <div className="panel panel-pad">
          <h3>Products added</h3>
          <p className="muted">Last 7 days</p>
          <svg viewBox={`0 0 ${W} ${H}`} className="chart">
            {[0, 1, 2, 3].map((i) => (
              <line key={i} className="grid" x1={padX} x2={W - padX}
                y1={top + i * ((H - top - bottom) / 3)} y2={top + i * ((H - top - bottom) / 3)} />
            ))}
            <polygon points={area} fill="rgba(59,130,246,.15)" />
            <polyline points={line} fill="none" stroke="#3b82f6" strokeWidth="3" />
            {pts.map((p) => (
              <g key={p.time}>
                <circle cx={p.x} cy={p.y} r="4.5" fill="#3b82f6" />
                <text x={p.x} y={p.y - 10} textAnchor="middle">{p.count}</text>
                <text x={p.x} y={H - 8} textAnchor="middle">{p.label}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="panel panel-pad">
          <h3>Stock health</h3>
          <p className="muted">All products</p>
          <div className="donut-wrap">
            <div className="donut" style={{ background: donut }}>
              <div className="donut-center"><div><strong>{stats.count}</strong><br />items</div></div>
            </div>
            <ul className="legend">
              <li><i style={{ background: '#10b981' }} /> In stock <b>{stats.ok}</b></li>
              <li><i style={{ background: '#f59e0b' }} /> Low stock <b>{stats.low}</b></li>
              <li><i style={{ background: '#ef4444' }} /> Out of stock <b>{stats.out}</b></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid2">
        <div className="panel panel-pad">
          <h3>Stock by category</h3>
          <p className="muted">Units on hand</p>
          {byCategory.rows.map(([name, units]) => (
            <div className="bar-row" key={name}>
              <span>{name}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(units / byCategory.max) * 100}%` }} />
              </div>
              <strong>{units}</strong>
            </div>
          ))}
        </div>

        <div className="panel panel-pad">
          <h3>Recent activity</h3>
          <p className="muted">What changed lately</p>
          {activity.length === 0 ? (
            <p className="muted">No activity yet.</p>
          ) : (
            <ul className="feed">
              {activity.map((a) => (
                <li key={a.id}>
                  <span className={`dot ${a.action}`}>{ICON[a.action] || '•'}</span>
                  <div>
                    <div><strong>{a.userName}</strong> {a.message}</div>
                    <span className="muted">{timeAgo(a.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => go('products')}>
            View all products
          </button>
        </div>
      </div>
    </div>
  );
}