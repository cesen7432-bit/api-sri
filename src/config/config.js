export const config = {
    server: {
        port: process.env.PORT || 3000,
        cors: {
            origin: process.env.CORS_ORIGIN
                ? process.env.CORS_ORIGIN.split(',')
                : ['http://localhost:3000', 'http://172.20.1.105'],
            credentials: true,
        },
    },
    puppeteer: {
        headless: process.env.NODE_ENV === 'production' ? 'new' : false,
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome-stable',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-software-rasterizer',
            '--disable-extensions',
            '--disable-background-networking',
            '--disable-default-apps',
            '--disable-sync',
            '--disable-translate',
            '--hide-scrollbars',
            '--metrics-recording-only',
            '--no-first-run',
            '--disable-gpu-compositing',
            '--disable-breakpad',
            '--window-size=1920,1080',
        ],
        defaultViewport: { width: 1400, height: 1000 },
        timeout: 60000,
    },
    pool: {
        size: parseInt(process.env.BROWSER_POOL_SIZE) || 3,
        requestTimeout: parseInt(process.env.REQUEST_TIMEOUT_MS) || 90000,
    },
    cache: {
        ttl: parseInt(process.env.CACHE_TTL_MS) || 60 * 60 * 1000,
    },
    urls: {
        sri: {
            base: 'https://srienlinea.sri.gob.ec/sri-en-linea/SriRucWeb/ConsultaRuc/Consultas/consultaRuc',
            contribuyente: 'https://srienlinea.sri.gob.ec/sri-catastro-sujeto-servicio-internet/rest/ConsolidadoContribuyente/obtenerPorNumerosRuc',
            establecimientos: 'https://srienlinea.sri.gob.ec/sri-catastro-sujeto-servicio-internet/rest/Establecimiento/consultarPorNumeroRuc',
        },
    },
};
