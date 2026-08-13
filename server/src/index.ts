import { createApp } from './app';
import { getDb } from './db';
import { seedIfEmpty } from './seed';

const PORT = parseInt(process.env.PORT || '3001', 10);

async function main(): Promise<void> {
  const db = getDb();
  await seedIfEmpty(db);

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[server] UAP Report Tracker API running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('[server] Fatal error:', err);
  process.exit(1);
});
