import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import Icon from './Icon';
import Menu from './Menu';
import { money, stockState, downloadCsv } from './utils';

const emptyForm = { name: '', price: '', stock: '', CategoryId: '' };
const PAGE_SIZE = 8;
const SORTERS = {
  id: (a, b) => a.id - b.id,
  name: (a, b) => a.name.localeCompare(b.name),
  price: (a, b) => Number(a.price) - Number(b.price),
  stock: (a, b) => a.stock - b.stock,
};

export default function Products({ user, notify, externalSearch = '', version }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(externalSearch);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState({ key: 'id', dir: 'asc' });
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [detail, setDetail] = useState(null);
  const isAdmin = user.role === 'admin';

  async function load() {
    try {
      const [p, c] = await Promise.all([api('/products'), api('/categories')]);
      setProducts(p);
      setCategories(c);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [version]);
  useEffect(() => { setSearch(externalSearch); }, [externalSearch]);
  useEffect(() => { setPage(1); }, [search, categoryFilter, status]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || (p.Category && p.Category.name.toLowerCase().includes(q))) &&
        (!categoryFilter || String(p.CategoryId) === categoryFilter) &&
        (!status || stockState(p.stock).cls === status)
    );
    rows.sort(SORTERS[sort.key]);
    if (sort.dir === 'desc') rows.reverse();
    return rows;
  }, [products, search, categoryFilter, status, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const from = filtered.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1;
  const to = Math.min(current * PAGE_SIZE, filtered.length);

  const sortBy = (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));
  const arrow = (key) => (sort.key === key ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : '');
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function openAdd() {
    setForm(emptyForm);
    setFormError('');
    setModal({ id: null });
  }

  function openEdit(p) {
    setForm({ name: p.name, price: String(p.price), stock: String(p.stock), CategoryId: p.CategoryId ? String(p.CategoryId) : '' });
    setFormError('');
    setModal({ id: p.id });
  }

  async function save(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    const body = {
      name: form.name,
      price: Number(form.price),
      stock: Number(form.stock || 0),
      CategoryId: form.CategoryId ? Number(form.CategoryId) : null,
    };
    try {
      if (modal.id) {
        await api(`/products/${modal.id}`, { method: 'PUT', body });
        notify('Product updated');
      } else {
        await api('/products', { method: 'POST', body });
        notify('Product added');
      }
      setModal(null);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function duplicate(p) {
    try {
      await api('/products', {
        method: 'POST',
        body: { name: `${p.name} (copy)`.slice(0, 100), price: Number(p.price), stock: p.stock, CategoryId: p.CategoryId },
      });
      notify('Product duplicated');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function remove() {
    try {
      await api(`/products/${toDelete.id}`, { method: 'DELETE' });
      notify('Product deleted');
      load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setToDelete(null);
    }
  }

  function exportCsv() {
    downloadCsv('products.csv', [
      ['Name', 'Category', 'Price', 'Stock'],
      ...filtered.map((p) => [p.name, p.Category ? p.Category.name : '', p.price, p.stock]),
    ]);
  }

  const rowMenu = (p) => [
    { label: 'View details', icon: 'search', onClick: () => setDetail(p) },
    ...(isAdmin
      ? [
          { label: 'Edit', icon: 'edit', onClick: () => openEdit(p) },
          { label: 'Duplicate', icon: 'copy', onClick: () => duplicate(p) },
          { divider: true },
          { label: 'Delete', icon: 'trash', danger: true, onClick: () => setToDelete(p) },
        ]
      : []),
  ];

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Products</h2>
          <p>{products.length} products in your inventory.</p>
        </div>
        <div className="ph-actions">
          <button className="btn ghost" onClick={exportCsv}><Icon name="download" size={16} /> Export CSV</button>
          {isAdmin && <button className="btn" onClick={openAdd}><Icon name="plus" size={16} /> Add product</button>}
        </div>
      </div>

      <div className="toolbar2">
        <div className="search-box">
          <Icon name="search" size={18} />
          <input placeholder="Search by name or category..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Any status</option>
          <option value="ok">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      <div className="panel">
        {filtered.length === 0 ? (
          <div className="empty">No products match your filters.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => sortBy('name')}>Product{arrow('name')}</th>
                    <th>Category</th>
                    <th className="sortable" onClick={() => sortBy('price')}>Price{arrow('price')}</th>
                    <th className="sortable" onClick={() => sortBy('stock')}>Stock{arrow('stock')}</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((p) => {
                    const s = stockState(p.stock);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="cell-main">
                            <span className="thumb">{p.name[0].toUpperCase()}</span>
                            <div><strong>{p.name}</strong><div className="cell-sub">ID #{p.id}</div></div>
                          </div>
                        </td>
                        <td>{p.Category ? p.Category.name : '-'}</td>
                        <td>{money.format(Number(p.price))}</td>
                        <td><strong>{p.stock}</strong></td>
                        <td><span className={`pill ${s.cls}`}>{s.label}</span></td>
                        <td className="td-actions"><Menu items={rowMenu(p)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <span>Showing {from}-{to} of {filtered.length}</span>
              <div>
                <button className="btn ghost sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
                <span>Page {current} of {pages}</span>
                <button className="btn ghost sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {modal && (
        <div className="overlay" onClick={() => setModal(null)}>
          <form className="modal" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <h3>{modal.id ? 'Edit product' : 'Add product'}</h3>
            <label>Name<input name="name" value={form.name} onChange={change} required /></label>
            <label>Price<input name="price" type="number" step="0.01" min="0" value={form.price} onChange={change} required /></label>
            <label>Stock<input name="stock" type="number" min="0" value={form.stock} onChange={change} /></label>
            <label>
              Category
              <select name="CategoryId" value={form.CategoryId} onChange={change}>
                <option value="">No category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            {formError && <p className="error">{formError}</p>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}

      {toDelete && (
        <div className="overlay" onClick={() => setToDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete product?</h3>
            <p>"{toDelete.name}" will be permanently removed.</p>
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn danger" onClick={remove}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="overlay" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{detail.name}</h3>
            <dl className="kv">
              <dt>Category</dt><dd>{detail.Category ? detail.Category.name : '-'}</dd>
              <dt>Price</dt><dd>{money.format(Number(detail.price))}</dd>
              <dt>Stock</dt><dd>{detail.stock} units</dd>
              <dt>Status</dt><dd><span className={`pill ${stockState(detail.stock).cls}`}>{stockState(detail.stock).label}</span></dd>
              <dt>Stock value</dt><dd>{money.format(Number(detail.price) * detail.stock)}</dd>
              <dt>Added</dt><dd>{new Date(detail.createdAt).toLocaleString()}</dd>
            </dl>
            <div className="modal-actions"><button className="btn" onClick={() => setDetail(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}