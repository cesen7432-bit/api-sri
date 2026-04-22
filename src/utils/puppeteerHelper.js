import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { config } from '../config/config.js';
import { Logger } from './logger.js';

puppeteer.use(StealthPlugin());

export class PuppeteerHelper {
    static async createBrowser() {
        return puppeteer.launch({
            headless: config.puppeteer.headless,
            executablePath: config.puppeteer.executablePath,
            args: config.puppeteer.args,
            pipe: true,
            timeout: config.puppeteer.timeout,
            defaultViewport: config.puppeteer.defaultViewport,
        });
    }

    static async createPage(browser) {
        const page = await browser.newPage();
        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36'
        );
        return page;
    }

    static async closeBrowser(browser) {
        try {
            if (browser) await browser.close();
        } catch (error) {
            Logger.warning('Error al cerrar navegador:', error);
        }
    }

    static delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
