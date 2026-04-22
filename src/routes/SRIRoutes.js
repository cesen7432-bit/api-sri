import express from 'express';
import { SRIController } from '../controllers/SRIController.js';
import { apiKeyMiddleware } from '../middleware/apiKey.js';
import { validateRUCMiddleware } from '../middleware/validateRUC.js';

const router = express.Router();

router.get('/sri-by-ruc', apiKeyMiddleware, validateRUCMiddleware, SRIController.GetByRUC);

export default router;
