require('dotenv').config();
const { ensureSchema } = require('./config/initDb');
const { seedIfNeeded } = require('./seed-on-start');
const pool = require('./config/database');

async function seed() {
  process.env.SEED_DEMO = 'true';
  await ensureSchema();
  await seedIfNeeded();
  console.log('Seed concluído! Conta demo: demo@sgv.com / demo123');
}

seed()
  .catch(console.error)
  .finally(() => pool.end());
