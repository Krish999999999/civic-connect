import { initDatabase, runMigrations, closeDatabase, getDialect } from '../config/db.js';
import { seedDatabase } from '../services/seedService.js';

const force = process.argv.includes('--force');

async function main() {
  try {
    await initDatabase();
    await runMigrations();
    const result = await seedDatabase({ force });
    console.log(`[CivicConnect] Seed result (${getDialect()}):`, result);
  } catch (err) {
    console.error('[CivicConnect] Seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

main();
