import { PuppeteerHelper } from '../utils/puppeteerHelper.js';
import { config } from '../config/config.js';
import { Logger } from '../utils/logger.js';
import { responseBase } from '../utils/responseBase.js';
import { browserPool } from '../utils/browserPool.js';
import { TTLCache } from '../utils/cache.js';

const cache = new TTLCache(config.cache.ttl);

export class SRIService {
    static async getByRUC(ruc) {
        const cached = cache.get(ruc);
        if (cached) {
            Logger.info(`Cache hit: RUC ${ruc}`);
            return cached;
        }

        const slot = await browserPool.acquire();
        let timeoutId;
        const timeout = new Promise((_, reject) => {
            timeoutId = setTimeout(
                () => reject(new Error(`Timeout excedido (${config.pool.requestTimeout / 1000}s)`)),
                config.pool.requestTimeout
            );
        });

        try {
            const result = await Promise.race([
                SRIService.#fetchData(slot.browser, ruc),
                timeout,
            ]);
            if (result.code === 1 && result.result.length > 0) {
                cache.set(ruc, result);
            }
            return result;
        } catch (error) {
            Logger.error('Error al consultar SRI:', error);
            return responseBase.error(`Error al consultar SRI: ${error.message}`);
        } finally {
            clearTimeout(timeoutId);
            browserPool.release(slot);
        }
    }

    static async #fetchData(browser, ruc) {
        const page = await PuppeteerHelper.createPage(browser);
        try {
            await page.setExtraHTTPHeaders({
                'Accept': 'application/json, text/plain, */*',
                'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
                'Referer': 'https://srienlinea.sri.gob.ec/',
                'Origin': 'https://srienlinea.sri.gob.ec/',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
            });
            await page.goto(config.urls.sri.base, { waitUntil: 'networkidle2', timeout: 30000 });
            const taxPayerData = await SRIService.#getTaxPayerData(page, ruc);
            const establishmentsData = await SRIService.#getEstablishmentsData(page, ruc);
            return SRIService.#processData(ruc, taxPayerData, establishmentsData);
        } finally {
            await page.close().catch(() => {});
        }
    }

    static async #getTaxPayerData(page, ruc) {
        const endpoint = `${config.urls.sri.contribuyente}?&ruc=${ruc}`;
        let response = await page.evaluate(async (url) => {
            try {
                const res = await fetch(url, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
                        'Referer': 'https://srienlinea.sri.gob.ec/',
                        'Origin': 'https://srienlinea.sri.gob.ec/',
                    },
                });
                return { status: res.status, text: await res.text() };
            } catch (error) {
                return { error: error.message };
            }
        }, endpoint);

        if (response.error) throw new Error(`Error en fetch de contribuyente: ${response.error}`);

        if (SRIService.#hasRecaptcha(response.text)) {
            response = await SRIService.#handleRecaptcha(page, ruc, endpoint);
        }

        if (response.status !== 200) {
            throw new Error(`Error HTTP ${response.status}: ${response.text}`);
        }

        return JSON.parse(response.text);
    }

    static async #getEstablishmentsData(page, ruc) {
        const endpoint = `${config.urls.sri.establecimientos}?numeroRuc=${ruc}`;
        let response = await page.evaluate(async (url) => {
            try {
                const res = await fetch(url, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
                        'Referer': 'https://srienlinea.sri.gob.ec/',
                        'Origin': 'https://srienlinea.sri.gob.ec/',
                    },
                });
                return { status: res.status, text: await res.text() };
            } catch (error) {
                return { error: error.message };
            }
        }, endpoint);

        if (response.error) throw new Error(`Error en fetch de establecimientos: ${response.error}`);

        if (SRIService.#hasRecaptcha(response.text)) {
            response = await SRIService.#handleRecaptcha(page, ruc, endpoint);
        }

        if (response.status === 200 && response.text.trim()) {
            return JSON.parse(response.text);
        }

        return [];
    }

    static #hasRecaptcha(text) {
        return (
            text.includes('recaptcha') ||
            text.includes('g-recaptcha') ||
            text.includes('The requested URL was rejected')
        );
    }

    static async #handleRecaptcha(page, ruc, apiUrl) {
        await page.goto(config.urls.sri.base, { waitUntil: 'networkidle2' });

        try {
            await page.type('input[name="numRuc"]', ruc);
            await page.click('button[id="btnConsulta"]');
        } catch (error) {
            Logger.warning('No se pudo interactuar con el formulario:', error);
        }

        for (let attempts = 0; attempts < 24; attempts++) {
            const content = await page.content();
            if (!SRIService.#hasRecaptcha(content)) {
                Logger.success('CAPTCHA resuelto, reintentando API...');
                return page.evaluate(async (url) => {
                    try {
                        const res = await fetch(url, {
                            method: 'GET',
                            headers: {
                                'Accept': 'application/json, text/plain, */*',
                                'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
                                'Referer': 'https://srienlinea.sri.gob.ec/',
                                'Origin': 'https://srienlinea.sri.gob.ec/',
                            },
                        });
                        return { status: res.status, text: await res.text() };
                    } catch (error) {
                        return { error: error.message };
                    }
                }, apiUrl);
            }
            await PuppeteerHelper.delay(5000);
        }

        throw new Error('CAPTCHA no pudo ser resuelto. Tiempo de espera agotado.');
    }

    static #processData(ruc, taxPayerData, establishmentsData) {
        if (!taxPayerData || taxPayerData.length === 0) {
            return responseBase.empty(`No se encontraron datos para el RUC: ${ruc}`);
        }

        const tp = taxPayerData[0];

        const data = {
            identification:             ruc,
            type_identification:        '04', 
            status:                     tp.estadoContribuyenteRuc || "",
            taxpayerType:               tp.tipoContribuyente || "",
            taxRegime:                  tp.regimen || "",
            name:                       tp.razonSocial || "",
            mainEconomicActivity:       tp.actividadEconomicaPrincipal || "",
            category:                   tp.categoria || "",
            requiredToKeepAccounting:   tp.obligadoLlevarContabilidad || "",
            withholdingAgent:           tp.agenteRetencion || "",
            specialTaxpayer:            tp.contribuyenteEspecial || "",
            ghostTaxpayer:              tp.contribuyenteFantasma || "",
            nonExistentTransactions:    tp.transaccionesInexistente || "",
            activityStartDate:          tp.informacionFechasContribuyente?.fechaInicioActividades || "",
            cessationDate:              tp.informacionFechasContribuyente?.fechaCese || "",
            activityRestartDate:        tp.informacionFechasContribuyente?.fechaReinicioActividades || "",
            lastUpdateDate:             tp.informacionFechasContribuyente?.fechaActualizacion || "",
            legalRepresentatives:       tp.representantesLegales || null,
            cancellationReason:         tp.motivoCancelacionSuspension || null,
            queryDate:                  new Date(),
            establishments:             [],
        };

        if (establishmentsData && establishmentsData.length > 0) {
            data.establishments = establishmentsData.map(est => ({
                number:         est.numeroEstablecimiento || "",
                name:           est.nombreFantasiaComercial || tp.razonSocial || "",
                address:        est.direccionCompleta || "",
                status:         est.estado || "",
                type:           est.tipoEstablecimiento || "",
                isHeadquarters: est.matriz === "SI",
            }));
        } else {
            data.establishments = [{
                number:         "001",
                name:           tp.razonSocial || "",
                address:        "MATRIZ",
                status:         tp.estadoContribuyenteRuc || "",
                type:           "MAT",
                isHeadquarters: true,
            }];
        }
        
        return responseBase.success('Consulta realizada exitosamente', data);
    }
}
