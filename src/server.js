import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { config } from './config/config.js';
import { Logger } from './utils/logger.js';
import { responseBase } from './utils/responseBase.js';
import { browserPool } from './utils/browserPool.js';
import { swaggerSpec } from './docs/swagger.js';
import SRIRoutes from './routes/SRIRoutes.js';

const app = express();
const port = config.server.port;

app.options('*', cors(config.server.cors));
app.use(cors(config.server.cors));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, _res, next) => {
    Logger.info(`${req.method} ${req.path}`, {
        query: req.query,
        body: req.method === 'POST' ? req.body : undefined,
    });
    next();
});

app.use('/api/', SRIRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));
app.get('/redocs', (_req, res) => {
    res.send(`<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API SRI Ecuador — ReDoc</title>
    <link href="https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700" rel="stylesheet" />
    <style>body { margin: 0; padding: 0; }</style>
  </head>
  <body>
    <redoc spec-url="/api-docs.json" expand-responses="200,400" hide-download-button></redoc>
    <script src="https://cdn.jsdelivr.net/npm/redoc/bundles/redoc.standalone.js"></script>
  </body>
</html>`);
});

app.get('/health', (_req, res) => {
    res.json(responseBase.success('OK', {
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        services: ['SRI'],
    }));
});

app.use((error, _req, res, _next) => {
    Logger.error('Error no manejado:', error);
    res.status(500).json(responseBase.error('Error interno del servidor'));
});

app.use('*', (req, res) => {
    res.status(404).json(responseBase.error(`Ruta no encontrada: ${req.originalUrl}`));
});

function validateEnvironment() {
    if (!process.env.PUPPETEER_EXECUTABLE_PATH) {
        Logger.warning('PUPPETEER_EXECUTABLE_PATH no configurado, usando ruta por defecto');
    }
    if (!process.env.API_KEY) {
        Logger.error('API_KEY no configurada. Defina la variable de entorno API_KEY para iniciar el servidor.');
        process.exit(1);
    }
}

async function start() {
    validateEnvironment();
    await browserPool.initialize();
    app.listen(port, () => {
        Logger.success(`Servidor iniciado en http://localhost:${port}`);
        Logger.info(`  - Health:    GET  http://localhost:${port}/health`);
        Logger.info(`  - SRI RUC:   GET  http://localhost:${port}/api/sri-by-ruc?ruc=...`);
        Logger.info(`  - Swagger:   GET  http://localhost:${port}/api-docs`);
        Logger.info(`  - ReDoc:     GET  http://localhost:${port}/redocs`);
    });
}

process.on('SIGTERM', async () => {
    Logger.info('Recibida señal SIGTERM, cerrando servidor...');
    await browserPool.shutdown();
    process.exit(0);
});

process.on('SIGINT', async () => {
    Logger.info('Recibida señal SIGINT, cerrando servidor...');
    await browserPool.shutdown();
    process.exit(0);
});

start();

export default app;
