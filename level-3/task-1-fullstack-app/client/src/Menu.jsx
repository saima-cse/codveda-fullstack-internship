import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

// Three-dot action menu. The popup is fixed-positioned so tables never clip it.
export default function Menu({ items, trigger }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({});
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  function toggle(e) {
    if (open) return setOpen(false);
    const r = e.currentTarget.getBoundingClientRect();
    const up = r.bottom + 240 > window.innerHeight;
    setPos({
      right: window.innerWidth - r.right,
      ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
    });
    setOpen(true);
  }

  return (
    <div className="menu" ref={ref}>
      {trigger ? trigger(toggle) : (
        <button className="icon-btn" aria-label="Actions" onClick={toggle}>
          <Icon name="dots" />
        </button>
      )}
      {open && (
        <div className="menu-pop" style={pos}>
          {items.map((it, i) =>
            it.divider ? (
              <hr key={i} />
            ) : (
              <button
                key={i}
                className={`menu-item ${it.danger ? 'danger' : ''}`}
                onClick={() => { setOpen(false); it.onClick(); }}
              >
                {it.icon && <Icon name={it.icon} size={16} />}
                {it.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}