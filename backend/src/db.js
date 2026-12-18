import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbUrl = (process.env.DATABASE_URL || '').trim();
const usePglite =
  !dbUrl ||
  dbUrl.startsWith('pglite://') ||
  dbUrl.includes('YOUR_PASSWORD');

function createPglitePool() {
  const dataDir = dbUrl.startsWith('pglite://')
    ? path.resolve(__dirname, '..', dbUrl.slice('pglite://'.length))
    : path.resolve(__dirname, '..', '.pglite-data');

  let dbInstance = null;
  let initPromise = null;
  let lockChain = Promise.resolve();

  async function ensureReady() {
    if (!initPromise) {
      initPromise = (async () => {
        const { PGlite } = await import('@electric-sql/pglite');
        dbInstance = new PGlite(dataDir);
        await dbInstance.waitReady;
        const sqlDir = path.resolve(__dirname, '..', 'sql');
        const schemaSql = fs.readFileSync(path.join(sqlDir, 'schema.sql'), 'utf8');
        const seedSql = fs.readFileSync(path.join(sqlDir, 'seed.sql'), 'utf8');
        await dbInstance.exec(schemaSql);
        await dbInstance.exec(seedSql);
        console.log(`Embedded PostgreSQL (PGlite) ready at ${dataDir}`);
        return dbInstance;
      })();
    }
    return initPromise;
  }

  async function runQuery(text, params) {
    const db = await ensureReady();
    const res = await db.query(text, params);
    const rows = res.rows ?? [];
    const rowCount = rows.length > 0 ? rows.length : (res.affectedRows ?? 0);
    return { ...res, rows, rowCount };
  }

  return {
    query: runQuery,
    async connect() {
      await ensureReady();
      let releaseLock;
      const prev = lockChain;
      lockChain = new Promise((resolve) => {
        releaseLock = resolve;
      });
      await prev;
      let released = false;
      return {
        query: runQuery,
        release() {
          if (!released) {
            released = true;
            releaseLock();
          }
        },
      };
    },
    on() {},
  };
}

let pool;
let initializeDatabase;
if (usePglite) {
  pool = createPglitePool();
  initializeDatabase = async () => {
    await pool.query('SELECT 1');
  };
} else {
  const { Pool } = pg;
  pool = new Pool({ connectionString: dbUrl });
  pool.on('error', (err) => console.error('Unexpected PostgreSQL pool error', err));
  initializeDatabase = async () => {
    const sqlDir = path.resolve(__dirname, '..', 'sql');
    const schemaSql = fs.readFileSync(path.join(sqlDir, 'schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(sqlDir, 'seed.sql'), 'utf8');
    await pool.query(schemaSql);
    await pool.query(seedSql);
    console.log('PostgreSQL schema and sample data ready');
  };
}

export { pool, initializeDatabase };
