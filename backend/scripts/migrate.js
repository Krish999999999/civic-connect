import { initDatabase, runMigrations, closeDatabase, getDialect } from '../config/db.js';

async function main() {
  try {
    await initDatabase();
    await runMigrations();
    console.log(`[CivicConnect] Database migrations completed using dialect: ${getDialect()}`);
  } catch (err) {
    console.error('[CivicConnect] Migration failed:', err);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

main();
