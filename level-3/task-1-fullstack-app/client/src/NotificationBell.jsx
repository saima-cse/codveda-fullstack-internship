import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { timeAgo } from './utils';

const COLOR = { info: '#3b82f6', success: '#10b981', warning: '#f59e0b', danger: '#ef4444' };

export default function NotificationBell({ rt }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="bell" ref={ref}>
      <button className="icon-btn" aria-label="Notifications" onClick={() => setOpen(!open)}>
        <Icon name="bell" />
        {rt.unread > 0 && <span className="bell-badge">{rt.unread > 9 ? '9+' : rt.unread}</span>}
      </button>

      {open && (
        <div className="bell-pop">
          <div className="bell-head">
            <strong>Notifications</strong>
            <div>
              <button onClick={rt.markAllRead} disabled={rt.unread === 0}>Mark all read</button>
              <button onClick={rt.clearAll} disabled={rt.notifications.length === 0}>Clear</button>
            </div>
          </div>
          <div className="bell-list">
            {rt.notifications.length === 0 ? (
              <p className="bell-empty">You are all caught up.</p>
            ) : (
              rt.notifications.map((n) => (
                <div key={n.id} className={`bell-item ${n.read ? '' : 'new'}`}>
                  <i style={{ background: COLOR[n.type] || COLOR.info }} />
                  <div>
                    <div>{n.message}</div>
                    <span className="muted">{timeAgo(n.createdAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}