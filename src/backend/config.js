import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');

export const config = {
  port: 3001,
  dbPath: process.env.DB_PATH ?? path.join(ROOT, 'data', 'launches.db'),
  serveStatic: process.env.SERVE_STATIC === 'true',
};
