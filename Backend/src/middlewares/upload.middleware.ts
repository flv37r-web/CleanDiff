// Importamos Multer para procesar subidas de archivos (multipart/form-data)
import multer from 'multer';

// Definimos el límite máximo de tamaño por archivo: 2 MB expresados en bytes
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;

// Configuramos Multer explícitamente con memoryStorage()
// Esto obliga a que los archivos se guarden únicamente como Buffers en la memoria RAM
// y NUNCA se escriban en el disco duro del servidor
const storage = multer.memoryStorage();

// Exportamos el middleware ya configurado para usarlo en nuestras rutas de Express
export const uploadFiles = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES, // Rechaza automáticamente archivos mayores a 2 MB
    files: 2, // Solo permitimos máximo 2 archivos por petición (Archivo A y Archivo B)
  },
});