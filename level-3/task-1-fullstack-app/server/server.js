require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const compression = require('compression');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sequelize = require('./db');
const { Category, Product, User, ActivityLog, Notification, ChatMessage } = require('./models');
const { authenticate, authorize } = require('./auth');
const rt = require('./realtime');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;
const LOW_STOCK = 10;

app.set('trust proxy', 1);
app.use(compression());
app.use(cors());
app.use(express.json());
app.use(cookieParser());

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
// Real-time work never blocks (or breaks) the HTTP response
const fire = (promise) => promise.catch((e) => console.error('Realtime error:', e.message));

app.param('id', (req, res, next, id) => {
  if (!Number.isInteger(Number(id))) {
    return res.status(400).json({ message: 'id must be an integer' });
  }
  next();
});

// ---------- Helpers ----------
const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 1000,
};

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const cleanEmail = (e) => String(e || '').trim().toLowerCase();
const logActivity = (user, action, message) =>
  ActivityLog.create({ action, message, userName: user.name });

// Tells admins when a product runs low or out
async function stockAlert(actor, product, before) {
  const s = product.stock;
  if (s === 0 && before !== 0) {
    await rt.notifyAdmins(actor.id, { type: 'danger', message: `"${product.name}" is out of stock` });
  } else if (s > 0 && s < LOW_STOCK && (before === undefined || before >= LOW_STOCK)) {
    await rt.notifyAdmins(actor.id, {
      type: 'warning',
      message: `"${product.name}" is low on stock (${s} left)`,
    });
  }
}

// ---------- Auth ----------
app.post('/api/auth/signup', wrap(async (req, res) => {
  const { name, password } = req.body;
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email: cleanEmail(req.body.email), password: hashed });
  res.status(201).json(publicUser(user));
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  const user = await User.unscoped().findOne({ where: { email: cleanEmail(email) } });
  const ok = user && (await bcrypt.compare(String(password), user.password));
  if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

  res.cookie('token', signToken(user), cookieOptions);
  res.json({ message: 'Logged in successfully', user: publicUser(user) });
}));

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json(publicUser(req.user));
});

app.put('/api/auth/profile', authenticate, wrap(async (req, res) => {
  await req.user.update({ name: req.body.name });
  res.json(publicUser(req.user));
}));

app.put('/api/auth/password', authenticate, wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }
  const user = await User.unscoped().findByPk(req.user.id);
  const ok = await bcrypt.compare(String(currentPassword || ''), user.password);
  if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
  await user.update({ password: await bcrypt.hash(newPassword, 10) });
  res.json({ message: 'Password updated' });
}));

// ---------- Users (admin only) ----------
app.get('/api/users', authenticate, authorize('admin'), wrap(async (req, res) => {
  res.json(await User.findAll({ order: [['id', 'ASC']] }));
}));

app.put('/api/users/:id/role', authenticate, authorize('admin'), wrap(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'role must be "user" or "admin"' });
  }
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  await user.update({ role });
  await logActivity(req.user, 'role', `changed ${user.name} to ${role}`);

  // User-specific real-time message, only to the person whose role changed
  if (user.id !== req.user.id) {
    fire(rt.notifyUsers([user.id], {
      type: role === 'admin' ? 'success' : 'info',
      message: `${req.user.name} changed your role to ${role}`,
    }));
    rt.refreshSession(user.id);
  }
  res.json(publicUser(user));
}));

app.delete('/api/users/:id', authenticate, authorize('admin'), wrap(async (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const name = user.name;
  await user.destroy();
  rt.disconnectUser(Number(req.params.id));
  await logActivity(req.user, 'deleted', `removed user ${name}`);
  res.json({ message: 'User deleted successfully' });
}));

// ---------- Categories ----------
app.get('/api/categories', authenticate, wrap(async (req, res) => {
  res.json(await Category.findAll({ order: [['id', 'ASC']] }));
}));

app.post('/api/categories', authenticate, authorize('admin'), wrap(async (req, res) => {
  const category = await Category.create({ name: req.body.name });
  await logActivity(req.user, 'created', `added category "${category.name}"`);
  rt.inventoryChanged('categories');
  res.status(201).json(category);
}));

app.put('/api/categories/:id', authenticate, authorize('admin'), wrap(async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  const oldName = category.name;
  await category.update({ name: req.body.name });
  await logActivity(req.user, 'updated', `renamed category "${oldName}" to "${category.name}"`);
  rt.inventoryChanged('categories');
  res.json(category);
}));

app.delete('/api/categories/:id', authenticate, authorize('admin'), wrap(async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  const name = category.name;
  await category.destroy();
  await logActivity(req.user, 'deleted', `deleted category "${name}"`);
  rt.inventoryChanged('categories');
  res.json({ message: 'Category deleted successfully' });
}));

// ---------- Products ----------
app.get('/api/products', authenticate, wrap(async (req, res) => {
  res.json(await Product.findAll({ include: Category, order: [['id', 'ASC']] }));
}));

app.get('/api/products/:id', authenticate, wrap(async (req, res) => {
  const product = await Product.findByPk(req.params.id, { include: Category });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
}));

app.post('/api/products', authenticate, authorize('admin'), wrap(async (req, res) => {
  const { name, price, stock, CategoryId } = req.body;
  const product = await Product.create({ name, price, stock, CategoryId });
  await logActivity(req.user, 'created', `added "${product.name}"`);
  fire(rt.notifyOthers(req.user.id, { type: 'info', message: `${req.user.name} added "${product.name}"` }));
  fire(stockAlert(req.user, product));
  rt.inventoryChanged('products');
  res.status(201).json(product);
}));

app.put('/api/products/:id', authenticate, authorize('admin'), wrap(async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  const before = product.stock;
  const { name, price, stock, CategoryId } = req.body;
  await product.update({ name, price, stock, CategoryId });
  await logActivity(req.user, 'updated', `updated "${product.name}"`);
  fire(stockAlert(req.user, product, before));
  rt.inventoryChanged('products');
  res.json(product);
}));

app.delete('/api/products/:id', authenticate, authorize('admin'), wrap(async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  const name = product.name;
  await product.destroy();
  await logActivity(req.user, 'deleted', `deleted "${name}"`);
  fire(rt.notifyOthers(req.user.id, { type: 'info', message: `${req.user.name} deleted "${name}"` }));
  rt.inventoryChanged('products');
  res.json({ message: 'Product deleted successfully' });
}));

// ---------- Activity feed ----------
app.get('/api/activity', authenticate, wrap(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 200);
  res.json(await ActivityLog.findAll({ order: [['createdAt', 'DESC']], limit }));
}));

// ---------- Notifications (each user only sees their own) ----------
app.get('/api/notifications', authenticate, wrap(async (req, res) => {
  const items = await Notification.findAll({
    where: { userId: req.user.id },
    order: [['createdAt', 'DESC']],
    limit: 30,
  });
  const unread = await Notification.count({ where: { userId: req.user.id, read: false } });
  res.json({ items, unread });
}));

app.put('/api/notifications/read', authenticate, wrap(async (req, res) => {
  await Notification.update({ read: true }, { where: { userId: req.user.id, read: false } });
  res.json({ message: 'Marked as read' });
}));

app.delete('/api/notifications', authenticate, wrap(async (req, res) => {
  await Notification.destroy({ where: { userId: req.user.id } });
  res.json({ message: 'Notifications cleared' });
}));

// ---------- Team chat history ----------
app.get('/api/chat', authenticate, wrap(async (req, res) => {
  const rows = await ChatMessage.findAll({ order: [['id', 'DESC']], limit: 50 });
  res.json(rows.reverse());
}));

// ---------- Serve the built React app (production) ----------
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      setHeaders: (res, file) => {
        // hashed asset files never change, so browsers can cache them for a year
        res.setHeader(
          'Cache-Control',
          file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'
        );
      },
    })
  );
  // Any other page request returns the React app
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// ---------- Errors ----------
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }
  if (
    err.name === 'SequelizeValidationError' ||
    err.name === 'SequelizeUniqueConstraintError'
  ) {
    return res.status(400).json({ message: err.errors.map((e) => e.message).join(', ') });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({ message: 'Invalid CategoryId' });
  }
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

// ---------- Start ----------
async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  const exists = await User.findOne({ where: { email: cleanEmail(ADMIN_EMAIL) } });
  if (exists) return;
  await User.create({
    name: 'Admin',
    email: cleanEmail(ADMIN_EMAIL),
    password: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: 'admin',
  });
  console.log('Admin user created');
}

(async () => {
  try {
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is missing in .env');
      process.exit(1);
    }
    await sequelize.authenticate();
    await sequelize.sync(); // also creates the new Notifications and ChatMessages tables
    await seedAdmin();
    rt.init(server);
    server.on('error', (err) => {
      console.error('Could not start server:', err.message);
      process.exit(1);
    });
    server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Startup failed:', err.message);
  }
})();