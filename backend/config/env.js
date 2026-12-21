import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'civicconnect-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbClient: (process.env.DB_CLIENT || 'sqlite').toLowerCase(),
  sqlitePath: path.resolve(__dirname, '..', process.env.SQLITE_PATH || './data/civicconnect.sqlite'),
  databaseUrl: process.env.DATABASE_URL || '',
  dbHost: process.env.DB_HOST || 'localhost',
  dbPort: Number(process.env.DB_PORT || 5432),
  dbName: process.env.DB_NAME || 'civicconnect',
  dbUser: process.env.DB_USER || 'postgres',
  dbPassword: process.env.DB_PASSWORD || 'password',
  dbSsl: process.env.DB_SSL === 'true',
  uploadDir: path.resolve(__dirname, '..', process.env.UPLOAD_DIR || '../uploads'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 5),
};
