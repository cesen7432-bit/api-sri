import { SRIService } from '../services/SRIService.js';
import { responseBase } from '../utils/responseBase.js';

export class SRIController {
    static async GetByRUC(req, res) {
        try {
            const response = await SRIService.getByRUC(String(req.query.ruc));
            return res.status(response.code === -1 ? 500 : 200).json(response);
        } catch (error) {
            return res.status(500).json(responseBase.error(String(error.message || error)));
        }
    }
}
