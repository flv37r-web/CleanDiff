// Importamos la aplicación configurada desde app.ts
// Nota: En TypeScript con módulo NodeNext se escribe '.js' en el import aunque el archivo fuente sea '.ts'
import app from './app.js';

// Definimos el puerto: usa la variable de entorno PORT si existe, o el puerto 3000 por defecto
const PORT = process.env.PORT || 3002;

// Encendemos el servidor HTTP para que empiece a escuchar peticiones entrantes
app.listen(PORT, () => {
  console.log(`Servidor CleanDiff corriendo en http://localhost:${PORT}`);
});