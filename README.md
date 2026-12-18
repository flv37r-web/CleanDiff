# CleanDiff — Manual de Usuario

1. Selecciona el formato (.env, JSON, YAML o .log).
2. Carga o pega Archivo A y Archivo B (máximo 2 MB).
3. Opcional: agrega palabras clave personalizadas a ocultar.
4. Haz clic en Comparar y exporta el reporte limpio en .md o .txt.



**CleanDiff** es una aplicación web para comparar archivos de configuración (`.env`, `JSON`, `YAML`) y registros (`.log`) ocultando automáticamente contraseñas, tokens y claves sensibles antes de mostrar los resultados o exportar un reporte.

Todo el procesamiento ocurre en **memoria RAM** (`multer.memoryStorage()`), sin base de datos y sin guardar archivos originales en el disco del servidor.

---

## 1. Requisitos previos

- Navegador web moderno (Chrome, Edge, Firefox o Safari).
- **Opción recomendada (cualquier computadora):** [Docker Desktop](https://www.docker.com/products/docker-desktop/) o Docker Engine con Docker Compose.
- **Opción local sin Docker:** Node.js (v20 o superior) y `npm`.

---

## 2. Cómo instalar y ejecutar la aplicación

### Opción A: Con Docker (recomendado)

1. Clona el repositorio y entra a la carpeta del proyecto:
   ```bash
   git clone <URL_DE_TU_REPOSITORIO>
   cd cleandiff
   ```
2. Construye y levanta los contenedores:
   ```bash
   docker compose up --build -d
   ```
3. Abre la aplicación en tu navegador:
   - **Página principal (Landing):** `http://localhost:8081`
   - **Comparador web:** `http://localhost:8081/app/`
   - **Verificación del backend:** `http://localhost:3002/api/health`

4. Para detener los contenedores cuando termines:
   ```bash
   docker compose down
   ```

### Opción B: En local sin Docker (modo desarrollo)

Necesitarás dos terminales abiertas:

**Terminal 1 — Backend (puerto 3002):**
```bash
cd Backend
npm install
npm run dev
```

**Terminal 2 — Frontend (puerto 5173):**
```bash
cd Frontend
npm install
# Indica la URL del backend local antes de iniciar (opcional si usas proxy)
# PowerShell: $env:VITE_API_URL="http://localhost:3002"; npm run dev
# Bash/Mac:   VITE_API_URL=http://localhost:3002 npm run dev
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

---

## 3. Guía paso a paso: cómo usar CleanDiff

### Paso 1. Selecciona el formato
En la barra superior del comparador elige el tipo de archivo que vas a revisar:
- **`.env`**: compara por nombre de variable sin importar el orden de las líneas.
- **`JSON`**: valida la sintaxis y aplana objetos anidados (ej. `database.host`) para comparar clave por clave.
- **`YAML`**: valida indentación usando modo seguro (`JSON_SCHEMA`) y compara propiedades anidadas.
- **`.log`**: compara texto secuencial línea por línea.

> **Tip:** Puedes hacer clic en **Cargar ejemplo** para llenar automáticamente los paneles con datos de prueba del formato seleccionado.

### Paso 2. Carga o pega tus archivos (Origen A y Destino B)
Tienes tres formas de ingresar el contenido en cada panel:
1. **Pegar texto** directamente en el editor (incluye numeración de líneas y contador de líneas/tamaño).
2. **Arrastrar y soltar** un archivo desde tu computadora sobre el recuadro de **Origen (A)** o **Destino (B)**.
3. Hacer clic en **Subir** en la esquina superior derecha de cada editor.

Controles adicionales de entrada:
- **`⇄` (Intercambiar):** invierte el contenido de Origen (A) y Destino (B) con un clic.
- **Limpiar:** borra ambos editores y las palabras clave adicionales.
- **Límite de tamaño:** máximo **2 MB** por archivo.

### Paso 3. Configura la protección de secretos
- **Ocultar secretos automáticamente:** viene **activada por defecto**. Se recomienda mantenerla encendida siempre que trabajes con archivos reales.
- **Palabras clave adicionales a ocultar (opcional):** si tu proyecto usa nombres internos que no son estándar (por ejemplo, `CLAVE_SAT, PIN_INTERNO, FOLIO_PRIVADO`), escríbelos separados por coma.
  - Se permiten hasta **20 palabras clave** por comparación (de 2 a 50 caracteres cada una).
  - Se tratan siempre como texto literal seguro (no como expresiones regulares libres) para evitar bloqueos del servidor.

### Paso 4. Ejecuta la comparación
Haz clic en **Comparar** o presiona **`Ctrl + Enter`** (`Cmd + Enter` en macOS).

### Paso 5. Interpreta los resultados

1. **Barra de auditoría de seguridad:**
   Indica cuántos secretos fueron protegidos antes de dibujar el diff y el desglose por categoría (por ejemplo, `SECRET: 2`, `JWT: 1`, `CUSTOM: 1`). Si desactivaste la sanitización, mostrará un aviso de advertencia.
2. **Visor de diferencias:**
   - **Verde (`+`):** clave o línea agregada en el Destino (B).
   - **Rojo (`-`):** clave o línea eliminada respecto al Origen (A).
   - **Ámbar (`~`):** valor modificado entre A y B.
   - **Detección inteligente de secretos modificados:** si una contraseña o token cambió entre A y B, el servidor compara sus huellas **SHA-256 en RAM** y la marca como modificada mostrando únicamente `[REDACTED_...]`, sin exponer jamás el valor real.
3. **Controles del visor:**
   - **Unificado / Dividido:** alterna entre una sola columna compacta o vista lado a lado (Origen A vs. Destino B).
   - **Todos / Solo cambios:** oculta las líneas sin cambios para enfocarte únicamente en lo que cambió.
   - **Copiar:** copia al portapapeles el resultado visible ya sanitizado.

### Paso 6. Exporta un reporte limpio
En la sección **Exportación segura**, haz clic en:
- **Descargar `.md`**: genera `cleandiff-report.md` (ideal para GitHub, Jira, Notion o documentación).
- **Descargar `.txt`**: genera `cleandiff-report.txt` (ideal para correo o chat).

> **Seguridad garantizada:** el servidor **siempre fuerza la sanitización** al generar cualquier reporte descargable, incluso si la desactivaste temporalmente en la pantalla.

### Paso 7. Consulta el historial local
El panel **Historial local** guarda automáticamente hasta **10 comparaciones** en tu navegador (`localStorage`), **únicamente cuando la sanitización estuvo activada**.
- Haz clic en **Ver diff** para volver a revisar una comparación anterior.
- Haz clic en **Limpiar historial** para borrar todos los registros locales.
- *Nota:* por privacidad, el historial no guarda los archivos originales; por ello los registros históricos son solo de consulta y no se vuelven a exportar.

---

## 4. ¿Qué secretos oculta automáticamente?

CleanDiff aplica detección en **3 capas**:

1. **Por nombre de clave:** variables que contengan `PASSWORD`, `PASSWD`, `SECRET`, `TOKEN`, `API_KEY`, `APIKEY`, `PRIVATE_KEY`, `ACCESS_KEY`, `CREDENTIAL` o `AUTH_KEY`.
2. **Por patrón de valor (sin importar el nombre de la variable):**
   - Llaves privadas PEM (`-----BEGIN ... PRIVATE KEY-----`).
   - Tokens JWT (`eyJ...`).
   - Claves de acceso de AWS (`AKIA...`).
   - Cadenas de conexión con credenciales (`postgres://`, `postgresql://`, `mysql://`, `mongodb://`, `redis://`, `amqp://`).
   - Encabezados `Bearer <token>`.
3. **Por palabras clave personalizadas:** cualquier término definido por el usuario en el campo opcional.

---

## 5. Ejemplos rápidos para probar

### Ejemplo `.env` (con palabra clave personalizada: `CLAVE_SAT`)

**Origen (A):**
```env
PORT=3001
DEBUG=true
DB_PASSWORD=vieja_clave_123
STRIPE_API_KEY=sk_live_999888
CLAVE_SAT=RFC990101XYZ
```

**Destino (B):**
```env
PORT=3002
NEW_FLAG=on
DB_PASSWORD=nueva_clave_456
STRIPE_API_KEY=sk_live_999888
CLAVE_SAT=RFC990101XYZ
```

**Resultado esperado:** `DB_PASSWORD` aparece como modificada con `[REDACTED_SECRET]`, `STRIPE_API_KEY` sin cambios con `[REDACTED_SECRET]`, `CLAVE_SAT` oculta como `[REDACTED_CUSTOM]`, `PORT` cambia de `3001 → 3002`, `DEBUG` se marca como eliminada y `NEW_FLAG` como agregada.

### Ejemplo de validación de sintaxis (`JSON` — Error HTTP 422)
- **Origen (A):** `{"ok": true}`
- **Destino (B):** `{"roto": }`

La interfaz mostrará una alerta indicando que falló el **Archivo B** y el motivo del error de sintaxis.

---

## 6. Solución de problemas frecuentes

| Código / Aviso | Causa | Cómo resolverlo |
| :--- | :--- | :--- |
| **HTTP 400** | Formato no soportado o más de 20 palabras clave personalizadas (o menores a 2 caracteres). | Elige `.env`, `JSON`, `YAML` o `.log` y revisa tus palabras clave separadas por coma. |
| **HTTP 413** | Uno de los archivos supera el límite de **2 MB**. | Reduce el tamaño del archivo o compara solo el bloque relevante. |
| **HTTP 422** | Error de sintaxis en Origen (A) o Destino (B). | Revisa la alerta roja en pantalla: indica el archivo afectado y, en `.env` o `YAML`, la línea exacta del fallo. |
| **Error de conexión** | El backend no está encendido o no responde. | Si usas Docker, revisa `docker compose ps`. En local, confirma que `Backend/` esté corriendo en el puerto `3002`. |

---

## 7. Limitaciones conocidas

- Las reglas basadas en expresiones regulares y nombres de clave pueden generar **falsos positivos** (por ejemplo, censurar una variable de prueba llamada `TOKEN_EJEMPLO=ninguno`) o **falsos negativos** ante credenciales con formatos propietarios no estándar.
- CleanDiff es una herramienta de **solo lectura**: no edita ni fusiona (merge) archivos originales.

---

## 8. Verificación y pruebas (para desarrolladores)

```bash
# Ejecutar pruebas unitarias e integración del backend (Vitest + Supertest)
cd Backend
npm test

# Compilar producción
npm run build

# Compilar frontend
cd ../Frontend
npm run build
```
