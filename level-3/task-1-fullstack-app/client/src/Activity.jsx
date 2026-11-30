import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import Icon from './Icon';
import { timeAgo } from './utils';

const FILTERS = [['all', 'All'], ['created', 'Created'], ['updated', 'Updated'], ['deleted', 'Deleted'], ['role', 'Roles']];
const ICON = { created: 'plus', updated: 'edit', deleted: 'trash', role: 'users' };

function dayLabel(date) {
  const d = new Date(date);
  const today = new Date();
  const diff = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Activity({ notify, version }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api('/activity?limit=100')
      .then(setItems)
      .catch((e) => notify(e.message, 'error'))
      .finally(() => setLoading(false));
   }, [notify, version]);

  const groups = useMemo(() => {
    const shown = items.filter((a) => filter === 'all' || a.action === filter);
    const map = new Map();
    shown.forEach((a) => {
      const k = dayLabel(a.createdAt);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(a);
    });
    return [...map.entries()];
  }, [items, filter]);

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Activity</h2>
          <p>A full history of who changed what.</p>
        </div>
      </div>

      <div className="chips">
        {FILTERS.map(([id, label]) => (
          <button key={id} className={`chip-btn ${filter === id ? 'on' : ''}`} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="panel panel-pad">
        {groups.length === 0 ? (
          <div className="empty">No activity to show.</div>
        ) : (
          groups.map(([day, list]) => (
            <div key={day}>
              <div className="tl-day">{day}</div>
              {list.map((a) => (
                <div className="tl-item" key={a.id}>
                  <span className={`dot ${a.action}`}><Icon name={ICON[a.action] || 'activity'} size={14} /></span>
                  <div className="tl-text">
                    <div><strong>{a.userName}</strong> {a.message}</div>
                    <span className="muted">{timeAgo(a.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}