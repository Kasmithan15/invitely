import { createApp } from './app.js';
import { config } from './config.js';
import { closeDb, initDb } from './db.js';
import { seed } from './seed.js';

await initDb();
await seed();

const server = createApp().listen(config.port, () => {
  console.log(`API running on http://localhost:${config.port}`);
  if (!config.databaseUrl) console.log('Using the embedded development database (server/.data)');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await closeDb();
    process.exit(0);
  }));
}
