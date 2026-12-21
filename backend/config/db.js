import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let sqliteDb = null;
let pgPool = null;
let activeDialect = env.dbClient === 'postgres' ? 'postgres' : 'sqlite';

function toPgPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

export function getDialect() {
  return activeDialect;
}

export async function initDatabase() {
  if (activeDialect === 'postgres') {
    const { default: pg } = await import('pg');
    const poolConfig = env.databaseUrl
      ? {
          connectionString: env.databaseUrl,
          ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
        }
      : {
          host: env.dbHost,
          port: env.dbPort,
          database: env.dbName,
          user: env.dbUser,
          password: env.dbPassword,
          ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
        };
    pgPool = new pg.Pool(poolConfig);
    await pgPool.query('SELECT 1');
    return;
  }

  // Zero-setup embedded relational SQLite via Node built-in node:sqlite
  const { DatabaseSync } = await import('node:sqlite');
  fs.mkdirSync(path.dirname(env.sqlitePath), { recursive: true });
  sqliteDb = new DatabaseSync(env.sqlitePath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
}

export async function runMigrations() {
  if (activeDialect === 'postgres') {
    const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(64) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pgPool.query(schemaSql);
    await pgPool.query(
      `INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING`,
      ['001_initial_schema']
    );
    return;
  }

  const migrationPath = path.resolve(__dirname, '../../database/migrations/001_initial_schema.sqlite.sql');
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  sqliteDb.exec(migrationSql);
  sqliteDb
    .prepare(`INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)`)
    .run('001_initial_schema');
}

export async function query(sql, params = []) {
  if (activeDialect === 'postgres') {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows;
  }
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...params).map((row) => ({ ...row }));
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function execute(sql, params = []) {
  if (activeDialect === 'postgres') {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return {
      rowCount: res.rowCount,
      insertId: res.rows?.[0]?.id ?? null,
      rows: res.rows,
    };
  }
  const stmt = sqliteDb.prepare(sql);
  const info = stmt.run(...params);
  return {
    rowCount: info.changes,
    insertId: Number(info.lastInsertRowid || 0),
    rows: [],
  };
}

export async function insertReturning(sql, params = [], pkColumn = 'id') {
  if (activeDialect === 'postgres') {
    const pgSql = sql.includes('RETURNING') ? sql : `${sql} RETURNING ${pkColumn}`;
    const res = await pgPool.query(toPgPlaceholders(pgSql), params);
    return Number(res.rows[0][pkColumn]);
  }
  const stmt = sqliteDb.prepare(sql);
  const info = stmt.run(...params);
  return Number(info.lastInsertRowid);
}

export async function closeDatabase() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}
