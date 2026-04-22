import { PuppeteerHelper } from './puppeteerHelper.js';
import { Logger } from './logger.js';
import { config } from '../config/config.js';

class BrowserPool {
    #slots = [];
    #queue = [];
    #initialized = false;

    async initialize() {
        if (this.#initialized) return;
        const size = config.pool.size;
        this.#slots = await Promise.all(
            Array.from({ length: size }, async () => ({
                browser: await PuppeteerHelper.createBrowser(),
                busy: false,
            }))
        );
        this.#initialized = true;
        Logger.success(`Browser pool inicializado con ${size} instancias`);
    }

    acquire() {
        const slot = this.#slots.find(s => !s.busy);
        if (slot) {
            slot.busy = true;
            return Promise.resolve(slot);
        }
        return new Promise(resolve => this.#queue.push(resolve));
    }

    release(slot) {
        if (this.#queue.length > 0) {
            const resolve = this.#queue.shift();
            resolve(slot);
        } else {
            slot.busy = false;
        }
    }

    async shutdown() {
        await Promise.all(this.#slots.map(s => PuppeteerHelper.closeBrowser(s.browser)));
        Logger.info('Browser pool cerrado');
    }
}

export const browserPool = new BrowserPool();
