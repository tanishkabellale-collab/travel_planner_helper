import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

function parseOrigins(raw) {
  return (raw || 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const serverConfig = Object.freeze({
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  databasePath: process.env.DATABASE_PATH
    ? path.resolve(serverRoot, process.env.DATABASE_PATH)
    : path.resolve(serverRoot, 'data', 'traveler_helper.db'),
});
