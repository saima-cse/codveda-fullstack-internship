require('dotenv').config();
const bcrypt = require('bcryptjs');
const sequelize = require('./db');
const { Category, Product, User, ActivityLog } = require('./models');

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000);

const categoryNames = ['Electronics', 'Furniture', 'Stationery', 'Clothing', 'Kitchen', 'Sports'];

// [name, price, stock, category, hours ago it was added]
const items = [
  ['Laptop Pro 15', 1250, 8, 'Electronics', 2],
  ['Wireless Mouse', 25, 120, 'Electronics', 5],
  ['Mechanical Keyboard', 80, 45, 'Electronics', 20],
  ['27" Monitor', 320, 6, 'Electronics', 30],
  ['USB-C Hub', 35, 0, 'Electronics', 50],
  ['Smartphone X', 699, 14, 'Electronics', 70],
  ['Office Chair', 180, 12, 'Furniture', 8],
  ['Standing Desk', 420, 4, 'Furniture', 26],
  ['Bookshelf', 95, 18, 'Furniture', 48],
  ['Desk Lamp', 30, 60, 'Furniture', 72],
  ['Notebook A5 (Pack of 5)', 12, 200, 'Stationery', 4],
  ['Gel Pens (Box of 12)', 8, 150, 'Stationery', 22],
  ['Stapler', 9, 7, 'Stationery', 45],
  ['Whiteboard Markers', 11, 0, 'Stationery', 100],
  ['Cotton T-Shirt', 15, 90, 'Clothing', 10],
  ['Denim Jacket', 65, 9, 'Clothing', 34],
  ['Running Shoes', 75, 22, 'Clothing', 60],
  ['Wool Scarf', 22, 3, 'Clothing', 90],
  ['Electric Kettle', 40, 25, 'Kitchen', 12],
  ['Blender', 55, 10, 'Kitchen', 40],
  ['Non-stick Pan', 28, 5, 'Kitchen', 80],
  ['Yoga Mat', 20, 70, 'Sports', 16],
  ['Dumbbell Set', 110, 11, 'Sports', 55],
  ['Football', 18, 2, 'Sports', 110],
];

const logs = [
  ['created', 'added "Laptop Pro 15"', 'Admin', 120],
  ['updated', 'updated "Wireless Mouse"', 'Admin', 300],
  ['created', 'added "Notebook A5 (Pack of 5)"', 'Admin', 240],
  ['deleted', 'deleted "Old Stapler"', 'Admin', 600],
  ['created', 'added category "Sports"', 'Admin', 900],
  ['updated', 'updated "Office Chair"', 'Admin', 1500],
  ['role', 'changed Sadia Rahman to admin', 'Admin', 2400],
];

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    // Clears demo tables (users are kept)
    await Product.destroy({ where: {} });
    await Category.destroy({ where: {} });
    await ActivityLog.destroy({ where: {} });

    const cats = {};
    for (const name of categoryNames) cats[name] = await Category.create({ name });

    for (const [name, price, stock, cat, h] of items) {
      await Product.create({
        name, price, stock,
        CategoryId: cats[cat].id,
        createdAt: hoursAgo(h),
      });
    }

    for (const [name, email] of [
      ['Rahim Uddin', 'rahim@example.com'],
      ['Sadia Rahman', 'sadia@example.com'],
      ['Karim Hossain', 'karim@example.com'],
    ]) {
      const exists = await User.findOne({ where: { email } });
      if (!exists) {
        await User.create({ name, email, password: await bcrypt.hash('User1234', 10) });
      }
    }

    for (const [action, message, userName, minutes] of logs) {
      await ActivityLog.create({
        action, message, userName,
        createdAt: new Date(Date.now() - minutes * 60 * 1000),
      });
    }

    console.log(`Seeded ${categoryNames.length} categories, ${items.length} products, demo users and activity.`);
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
})();