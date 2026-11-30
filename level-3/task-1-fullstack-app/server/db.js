require('dotenv').config();
const { Sequelize } = require('sequelize');

const base = { dialect: 'postgres', logging: false };

// Production (Render + Neon) uses DATABASE_URL, local development uses the DB_* values
const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      ...base,
      dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
    })
  : new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      ...base,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
    });

module.exports = sequelize;