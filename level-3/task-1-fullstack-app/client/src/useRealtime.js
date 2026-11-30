import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { connectSocket, disconnectSocket, getSocket } from './socket';

export default function useRealtime(user, setUser, notify) {
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [online, setOnline] = useState([]);
  const [messages, setMessages] = useState([]);
  const [version, setVersion] = useState(0); // goes up when inventory data changes
  const timer = useRef(null);
  const userId = user ? user.id : null;

  useEffect(() => {
    if (!userId) return undefined;
    console.log('Realtime starting for user', userId);
    let alive = true;

    setNotifications([]);
    setUnread(0);
    setMessages([]);
    setOnline([]);

    api('/notifications')
      .then((d) => { if (alive) { setNotifications(d.items); setUnread(d.unread); } })
      .catch(() => {});
    api('/chat').then((m) => { if (alive) setMessages(m); }).catch(() => {});

    const socket = connectSocket();

    // Many changes in a short time cause only one refetch
    const bump = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setVersion((v) => v + 1), 400);
    };

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => console.error('Socket error:', err.message));
    socket.on('notification', (n) => {
      setNotifications((list) => [n, ...list].slice(0, 30));
      setUnread((u) => u + 1);
      notify(n.message, n.type === 'danger' || n.type === 'warning' ? 'error' : 'success');
    });
    socket.on('inventory:changed', bump);
    socket.on('presence', setOnline);
    socket.on('chat:message', (m) => setMessages((list) => [...list, m].slice(-100)));
    socket.on('session:refresh', () => {
      api('/auth/me').then(setUser).catch(() => {});
    });

    return () => {
      alive = false;
      clearTimeout(timer.current);
      disconnectSocket();
      setConnected(false);
    };
  }, [userId, setUser, notify]);

  const markAllRead = useCallback(async () => {
    await api('/notifications/read', { method: 'PUT' });
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
  }, []);

  const clearAll = useCallback(async () => {
    await api('/notifications', { method: 'DELETE' });
    setNotifications([]);
    setUnread(0);
  }, []);

  const sendChat = useCallback(
    (text) =>
      new Promise((resolve) => {
        const s = getSocket();
        if (!s) return resolve({ ok: false, message: 'Not connected' });
        s.timeout(5000).emit('chat:send', text, (err, res) => {
          resolve(err ? { ok: false, message: 'No response from server' } : res);
        });
      }),
    []
  );

  return { connected, notifications, unread, online, messages, version, markAllRead, clearAll, sendChat };
}