import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';

import { env } from './config/env.js';
import { initDatabase, runMigrations, getDialect } from './config/db.js';
import { seedDatabase } from './services/seedService.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import businessRoutes from './routes/businessRoutes.js';
import productRoutes from './routes/productRoutes.js';
import metaRoutes from './routes/metaRoutes.js';

const app = express();

// Security headers (relaxed crossOriginResourcePolicy so uploaded images load on frontend origin)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = env.frontendUrl.split(',').map((s) => s.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
        return cb(null, true);
      }
      cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again shortly.' },
});

// Ensure uploads directory exists and serve uploaded images statically
fs.mkdirSync(path.join(env.uploadDir, 'complaints'), { recursive: true });
fs.mkdirSync(path.join(env.uploadDir, 'businesses'), { recursive: true });
app.use('/uploads', express.static(env.uploadDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'CivicConnect API',
    dialect: getDialect(),
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/businesses', businessRoutes);
app.use('/api/products', productRoutes);
app.use('/api/meta', metaRoutes);

app.use('/api/*', notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await initDatabase();
    await runMigrations();
    const seedResult = await seedDatabase({ force: false });
    if (!seedResult.skipped) {
      console.log('[CivicConnect] Initial demo seed completed:', seedResult.summary);
    }

    app.listen(env.port, () => {
      console.log(
        `[CivicConnect] Backend API running on http://localhost:${env.port} (db: ${getDialect()})`
      );
    });
  } catch (err) {
    console.error('[CivicConnect] Failed to start server:', err);
    process.exit(1);
  }
}

start();
