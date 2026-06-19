'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const swaggerSpec = require('./docs/swagger');
const sanitizeRequest = require('./middlewares/sanitize.middleware');
const { csrfProtection } = require('./middlewares/csrf.middleware');
const { notFound, errorHandler } = require('./middlewares/error.middleware');
const routes = require('./routes');

const app = express();

app.set('trust proxy', 1);

// --- Security headers (XSS, clickjacking, etc.) ---
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow serving uploaded images
  })
);

// --- CORS (credentials for the CSRF cookie) ---
app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-csrf-token'],
  })
);

// --- Body parsing + cookies ---
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// --- Global rate limit (broad abuse protection) ---
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// --- Input sanitization (anti stored-XSS) ---
app.use(sanitizeRequest);

// --- CSRF protection (double-submit cookie) for state-changing requests ---
app.use(csrfProtection);

// --- Static: uploaded files ---
app.use('/uploads', express.static(path.join(process.cwd(), env.uploadDir)));

// --- Swagger docs (tunjangan module) ---
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

// --- API routes ---
app.use('/api', routes);

// --- 404 + error handler ---
app.use(notFound);
app.use(errorHandler);

module.exports = app;
