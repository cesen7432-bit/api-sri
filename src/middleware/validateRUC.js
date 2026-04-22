import { validateRUC } from '../utils/rucValidator.js';
import { responseBase } from '../utils/responseBase.js';

export function validateRUCMiddleware(req, res, next) {
    const { ruc } = req.query;
    if (!ruc) {
        return res.status(400).json(responseBase.error("El parámetro 'ruc' es requerido"));
    }
    if (!validateRUC(String(ruc))) {
        return res.status(400).json(responseBase.error("El RUC ingresado no es válido"));
    }
    next();
}
