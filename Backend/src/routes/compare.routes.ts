import { Router } from 'express';
import { uploadFiles } from '../middlewares/upload.middleware.js';
import { handleCompare } from '../controllers/compare.controller.js';

const router = Router();

// Definimos POST /api/compare pasando primero por Multer en memoria RAM
// Acepta hasta 1 archivo en 'fileA' y 1 archivo en 'fileB' (si viene JSON puro, Multer simplemente deja pasar)
router.post(
  '/compare',
  uploadFiles.fields([
    { name: 'fileA', maxCount: 1 },
    { name: 'fileB', maxCount: 1 },
  ]),
  handleCompare
);

export default router;