import { useEffect, useState } from 'react';
import { api } from './api';
import Menu from './Menu';

export default function Users({ me, notify }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);

  async function load() {
    try {
      setUsers(await api('/users'));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function setRole(u, role) {
    try {
      await api(`/users/${u.id}/role`, { method: 'PUT', body: { role } });
      notify(`${u.name} is now ${role}`);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function remove() {
    try {
      await api(`/users/${toDelete.id}`, { method: 'DELETE' });
      notify('User deleted');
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
          <h2>Users</h2>
          <p>{users.length} accounts. Only admins can see this page.</p>
        </div>
      </div>

      <div className="panel">
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr><th>User</th><th>Role</th><th>Joined</th><th></th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cell-main">
                      <span className="avatar-sm">{u.name[0].toUpperCase()}</span>
                      <div>
                        <strong>{u.name}</strong>{u.id === me.id && <span className="muted"> (you)</span>}
                        <div className="cell-sub">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className={`badge ${u.role}`}>{u.role}</span></td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="td-actions">
                    {u.id !== me.id && (
                      <Menu items={[
                        { label: u.role === 'admin' ? 'Make user' : 'Make admin', icon: 'users', onClick: () => setRole(u, u.role === 'admin' ? 'user' : 'admin') },
                        { divider: true },
                        { label: 'Delete user', icon: 'trash', danger: true, onClick: () => setToDelete(u) },
                      ]} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {toDelete && (
        <div className="overlay" onClick={() => setToDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete user?</h3>
            <p>{toDelete.name} ({toDelete.email}) will lose access immediately.</p>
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