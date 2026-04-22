import { responseBase } from '../utils/responseBase.js';

const API_KEY = process.env.API_KEY;

export function apiKeyMiddleware(req, res, next) {
    const key = req.headers['x-api-key'];
    if (!key || key !== API_KEY) {
        return res.status(401).json(responseBase.error('API key inválida o ausente'));
    }
    next();
}
