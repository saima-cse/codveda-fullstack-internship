import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import Icon from './Icon';
import Menu from './Menu';
import { money } from './utils';

export default function Categories({ user, notify, version }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const isAdmin = user.role === 'admin';

  async function load() {
    try {
      const [c, p] = await Promise.all([api('/categories'), api('/products')]);
      setCategories(c);
      setProducts(p);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [version]);

  const stats = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (!map[p.CategoryId]) map[p.CategoryId] = { count: 0, units: 0, value: 0 };
      map[p.CategoryId].count += 1;
      map[p.CategoryId].units += p.stock;
      map[p.CategoryId].value += Number(p.price) * p.stock;
    });
    return map;
  }, [products]);

  function openAdd() { setName(''); setError(''); setModal({ id: null }); }
  function openRename(c) { setName(c.name); setError(''); setModal({ id: c.id }); }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      if (modal.id) {
        await api(`/categories/${modal.id}`, { method: 'PUT', body: { name } });
        notify('Category renamed');
      } else {
        await api('/categories', { method: 'POST', body: { name } });
        notify('Category added');
      }
      setModal(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    try {
      await api(`/categories/${toDelete.id}`, { method: 'DELETE' });
      notify('Category deleted');
      load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setToDelete(null);
    }
  }

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Categories</h2>
          <p>Group your products to keep the inventory organised.</p>
        </div>
        {isAdmin && (
          <div className="ph-actions">
            <button className="btn" onClick={openAdd}><Icon name="plus" size={16} /> Add category</button>
          </div>
        )}
      </div>

      {categories.length === 0 ? (
        <div className="panel"><div className="empty">No categories yet.</div></div>
      ) : (
        <div className="cat-grid">
          {categories.map((c) => {
            const s = stats[c.id] || { count: 0, units: 0, value: 0 };
            return (
              <div className="cat-card" key={c.id}>
                <div className="cat-top">
                  <div className="cell-main">
                    <span className="thumb lg">{c.name[0].toUpperCase()}</span>
                    <div><strong>{c.name}</strong><div className="cell-sub">Category #{c.id}</div></div>
                  </div>
                  {isAdmin && (
                    <Menu items={[
                      { label: 'Rename', icon: 'edit', onClick: () => openRename(c) },
                      { divider: true },
                      { label: 'Delete', icon: 'trash', danger: true, onClick: () => setToDelete(c) },
                    ]} />
                  )}
                </div>
                <div className="cat-metrics">
                  <div><small>Products</small><strong>{s.count}</strong></div>
                  <div><small>Units</small><strong>{s.units}</strong></div>
                  <div><small>Value</small><strong>{money.format(s.value).replace('.00', '')}</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <div className="overlay" onClick={() => setModal(null)}>
          <form className="modal" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <h3>{modal.id ? 'Rename category' : 'Add category'}</h3>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
            {error && <p className="error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </div>
      )}

      {toDelete && (
        <div className="overlay" onClick={() => setToDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete category?</h3>
            <p>"{toDelete.name}" will be removed. Its products are kept and become uncategorized.</p>
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn danger" onClick={remove}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}