import { Router } from 'express';
import { uploadFiles } from '../middlewares/upload.middleware.js';
import { handleExport } from '../controllers/export.controller.js';

const router = Router();

// Definimos POST /api/export aceptando tanto JSON como archivos en memoria RAM (Multer)
router.post(
  '/export',
  uploadFiles.fields([
    { name: 'fileA', maxCount: 1 },
    { name: 'fileB', maxCount: 1 },
  ]),
  handleExport
);

export default router;