const { Server } = require('socket.io');
const cookie = require('cookie');
const jwt = require('jsonwebtoken');
// Reads one cookie value from the raw Cookie header
function getCookie(header, name) {
  const part = String(header || '')
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : undefined;
}
const { User, Notification, ChatMessage } = require('./models');

let io = null;
const online = new Map(); // userId -> { id, name, count }

const onlineList = () => [...online.values()].map(({ id, name }) => ({ id, name }));

function init(server) {
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true },
  });

  // Only logged-in users can connect: the JWT cookie is verified in the handshake
    io.use(async (socket, next) => {
    try {
            const token = getCookie(socket.handshake.headers.cookie, 'token');
      if (!token) {
        console.log('Socket rejected: no token cookie');
        return next(new Error('Not authenticated'));
      }
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(payload.id);
      if (!user) {
        console.log('Socket rejected: user not found');
        return next(new Error('User not found'));
      }
      socket.data.user = { id: user.id, name: user.name };
      next();
    } catch (err) {
      console.log('Socket rejected:', err.message);
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, name } = socket.data.user;

    // Every user has a private room, so notifications reach only the right person
    socket.join(`user:${id}`);

    // Presence: broadcast only when a user comes online for the first time
    const entry = online.get(id) || { id, name, count: 0 };
    entry.count += 1;
    online.set(id, entry);
    if (entry.count === 1) io.emit('presence', onlineList());
    else socket.emit('presence', onlineList());

    // Team chat (client -> server -> everyone), with a small rate limit
    let sent = [];
    socket.on('chat:send', async (text, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      const now = Date.now();
      sent = sent.filter((t) => now - t < 5000);
      if (sent.length >= 5) return reply({ ok: false, message: 'Slow down a little' });
      const clean = String(text || '').trim().slice(0, 500);
      if (!clean) return reply({ ok: false, message: 'Message is empty' });
      sent.push(now);
      try {
        const msg = await ChatMessage.create({ userId: id, userName: name, text: clean });
        io.emit('chat:message', msg.toJSON());
        reply({ ok: true });
      } catch (err) {
        console.error('Chat error:', err.message);
        reply({ ok: false, message: 'Could not send message' });
      }
    });

    socket.on('disconnect', () => {
      const e = online.get(id);
      if (!e) return;
      e.count -= 1;
      if (e.count <= 0) {
        online.delete(id);
        io.emit('presence', onlineList());
      }
    });
  });
}

// Tiny signal: clients refetch their own data (they debounce it)
function inventoryChanged(kind) {
  if (io) io.emit('inventory:changed', { kind });
}

// Saves a notification row per user, then pushes it to that user's room only
async function notifyUsers(userIds, { type = 'info', message }) {
  if (userIds.length === 0) return;
  const rows = await Notification.bulkCreate(userIds.map((userId) => ({ userId, type, message })));
  if (io) rows.forEach((n) => io.to(`user:${n.userId}`).emit('notification', n.toJSON()));
}

async function notifyOthers(actorId, payload) {
  const users = await User.unscoped().findAll({ attributes: ['id'] });
  await notifyUsers(users.map((u) => u.id).filter((id) => id !== actorId), payload);
}

async function notifyAdmins(actorId, payload) {
  const admins = await User.unscoped().findAll({ where: { role: 'admin' }, attributes: ['id'] });
  await notifyUsers(admins.map((u) => u.id).filter((id) => id !== actorId), payload);
}

// Tells that user's browser to reload its own profile (for example after a role change)
function refreshSession(userId) {
  if (io) io.to(`user:${userId}`).emit('session:refresh');
}

function disconnectUser(userId) {
  if (io) io.in(`user:${userId}`).disconnectSockets(true);
}

module.exports = { init, inventoryChanged, notifyUsers, notifyOthers, notifyAdmins, refreshSession, disconnectUser };