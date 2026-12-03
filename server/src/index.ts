import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { initFirebaseAdmin } from './config/firebase.js';
import { isImageKitConfigured } from './config/imagekit.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/auth.js';
import { portalRouter } from './routes/portal.js';
import { adminRouter } from './routes/admin.js';
import { electionsRouter } from './routes/elections.js';
import { pharmifyRouter } from './routes/pharmify.js';
import { uploadsRouter } from './routes/uploads.js';
import { ensureInitialSeedData } from './seed/initialData.js';
import { getStorageMode } from './services/dataStore.js';
import { getAIProviderStatus } from './services/aiProviders.js';

export function createApp() {
  initFirebaseAdmin();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  const corsOptions: cors.CorsOptions = {
    origin: env.corsOrigin,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 86400,
    optionsSuccessStatus: 204,
  };
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(express.json({ limit: '35mb' }));
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'SUPSA Backend API',
      storageMode: getStorageMode(),
      imagekitConfigured: isImageKitConfigured(),
      ai: getAIProviderStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/portal', portalRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/elections', electionsRouter);
  app.use('/api/pharmify', pharmifyRouter);
  app.use('/api/uploads', uploadsRouter);

  app.use(errorHandler);
  return app;
}

const isMainModule =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (process.env.SUPSA_AUTOSTART !== 'false' && (isMainModule || process.env.NODE_ENV !== 'test')) {
  const app = createApp();
  ensureInitialSeedData()
    .then(() => {
      app.listen(env.port, () => {
        console.log(
          `[SUPSA API] Running on http://localhost:${env.port} (storage: ${getStorageMode()})`
        );
      });
    })
    .catch((err) => {
      console.error('[SUPSA API] Startup failed:', err);
      process.exit(1);
    });
}
