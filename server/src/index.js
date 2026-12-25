import { serverConfig } from './config.js';
import { getDatabase, closeDatabase } from './db/connection.js';
import { seedPhrasebook } from './db/seed.js';
import { createApp } from './app.js';

const db = getDatabase();
const seedSummary = seedPhrasebook(db);
console.log(
  `Database ready (${seedSummary.languages} languages, ${seedSummary.categories} categories, ${seedSummary.totalSeedPhrases} seed phrases, ${seedSummary.phrasesInserted} newly inserted).`
);

const app = createApp(db);
const server = app.listen(serverConfig.port, '127.0.0.1', () => {
  console.log(`Traveler Helper API listening on http://127.0.0.1:${serverConfig.port}`);
});

function shutdown() {
  console.log('\nShutting down server...');
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
