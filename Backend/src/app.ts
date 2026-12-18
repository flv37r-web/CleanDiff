import express, { Request, Response } from 'express';
import cors from 'cors';
import compareRoutes from './routes/compare.routes.js';
// Importamos las rutas de exportación de reportes (.md / .txt)
import exportRoutes from './routes/export.routes.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'cleandiff-backend',
    timestamp: new Date().toISOString(),
  });
});

// Registramos los endpoints del backend bajo el prefijo /api
app.use('/api', compareRoutes);
app.use('/api', exportRoutes);

export default app;


