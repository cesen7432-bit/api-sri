export const swaggerSpec = {
    openapi: '3.0.0',
    info: {
        title: 'API SRI Ecuador',
        version: '1.0.0',
        description: 'Consulta de datos de contribuyentes del SRI de Ecuador por RUC.',
        contact: {
            name: 'Soporte',
            email: 'steven.r.cesen@hotmail.com',
        },
    },
    servers: [
        { url: '/', description: 'Servidor actual' },
    ],
    security: [{ ApiKeyAuth: [] }],
    components: {
        securitySchemes: {
            ApiKeyAuth: {
                type: 'apiKey',
                in: 'header',
                name: 'x-api-key',
                description: 'API key requerida para todos los endpoints. Enviar en el header `x-api-key`.',
            },
        },
        schemas: {
            ResponseBase: {
                type: 'object',
                properties: {
                    code:    { type: 'integer', enum: [1, -1], description: '1 = éxito, -1 = error' },
                    message: { type: 'string', example: 'Consulta realizada exitosamente' },
                    result:  { type: 'array', items: {} },
                },
            },
            Establishment: {
                type: 'object',
                properties: {
                    number:         { type: 'string', example: '001' },
                    name:           { type: 'string', example: 'EMPRESA S.A.' },
                    address:        { type: 'string', example: 'AV. AMAZONAS Y NACIONES UNIDAS' },
                    status:         { type: 'string', example: 'ABIERTO' },
                    type:           { type: 'string', example: 'MAT' },
                    isHeadquarters: { type: 'boolean', example: true },
                },
            },
            TaxpayerData: {
                type: 'object',
                properties: {
                    identification:             { type: 'string', example: '1792060346001' },
                    type_identification:        { type: 'string', example: '04' },
                    status:                     { type: 'string', example: 'ACTIVO' },
                    taxpayerType:               { type: 'string', example: 'SOCIEDAD' },
                    taxRegime:                  { type: 'string', example: 'GENERAL' },
                    name:                       { type: 'string', example: 'EMPRESA EJEMPLO S.A.' },
                    mainEconomicActivity:       { type: 'string', example: 'VENTA AL POR MAYOR DE PRODUCTOS' },
                    category:                   { type: 'string', example: '' },
                    requiredToKeepAccounting:   { type: 'string', example: 'SI' },
                    withholdingAgent:           { type: 'string', example: 'NO' },
                    specialTaxpayer:            { type: 'string', example: 'NO' },
                    ghostTaxpayer:              { type: 'string', example: 'NO' },
                    nonExistentTransactions:    { type: 'string', example: 'NO' },
                    activityStartDate:          { type: 'string', example: '01/01/2010' },
                    cessationDate:              { type: 'string', example: '' },
                    activityRestartDate:        { type: 'string', example: '' },
                    lastUpdateDate:             { type: 'string', example: '15/03/2024' },
                    legalRepresentatives:       { type: 'array', nullable: true, items: { type: 'object' } },
                    cancellationReason:         { type: 'string', nullable: true },
                    queryDate:                  { type: 'string', format: 'date-time' },
                    establishments: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/Establishment' },
                    },
                },
            },
            SuccessResponse: {
                allOf: [
                    { $ref: '#/components/schemas/ResponseBase' },
                    {
                        properties: {
                            code:   { example: 1 },
                            result: { items: { $ref: '#/components/schemas/TaxpayerData' } },
                        },
                    },
                ],
            },
            EmptyResponse: {
                allOf: [
                    { $ref: '#/components/schemas/ResponseBase' },
                    {
                        properties: {
                            code:    { example: 1 },
                            message: { example: 'No se encontraron datos para el RUC: 1234567890001' },
                            result:  { example: [] },
                        },
                    },
                ],
            },
            ErrorResponse: {
                allOf: [
                    { $ref: '#/components/schemas/ResponseBase' },
                    {
                        properties: {
                            code:   { example: -1 },
                            result: { example: [] },
                        },
                    },
                ],
            },
        },
        responses: {
            Unauthorized: {
                description: 'API key inválida o ausente',
                content: {
                    'application/json': {
                        schema: { $ref: '#/components/schemas/ErrorResponse' },
                        example: { code: -1, message: 'API key inválida o ausente', result: [] },
                    },
                },
            },
        },
    },
    paths: {
        '/api/sri-by-ruc': {
            get: {
                summary: 'Consultar datos de contribuyente por RUC',
                description: 'Retorna información del contribuyente y sus establecimientos registrados en el SRI.',
                tags: ['SRI'],
                parameters: [
                    {
                        name: 'ruc',
                        in: 'query',
                        required: true,
                        description: 'RUC ecuatoriano de 13 dígitos',
                        schema: { type: 'string', minLength: 13, maxLength: 13, example: '1792060346001' },
                    },
                ],
                responses: {
                    200: {
                        description: 'Consulta exitosa. Si el RUC no existe, `result` devuelve un array vacío.',
                        content: {
                            'application/json': {
                                schema: {
                                    oneOf: [
                                        { $ref: '#/components/schemas/SuccessResponse' },
                                        { $ref: '#/components/schemas/EmptyResponse' },
                                    ],
                                },
                                examples: {
                                    'Con datos': {
                                        value: {
                                            code: 1,
                                            message: 'Consulta realizada exitosamente',
                                            result: [{
                                                identification: '1792060346001',
                                                type_identification: '04',
                                                status: 'ACTIVO',
                                                taxpayerType: 'SOCIEDAD',
                                                taxRegime: 'GENERAL',
                                                name: 'EMPRESA EJEMPLO S.A.',
                                                mainEconomicActivity: 'VENTA AL POR MAYOR DE PRODUCTOS',
                                                category: '',
                                                requiredToKeepAccounting: 'SI',
                                                withholdingAgent: 'NO',
                                                specialTaxpayer: 'NO',
                                                ghostTaxpayer: 'NO',
                                                nonExistentTransactions: 'NO',
                                                activityStartDate: '01/01/2010',
                                                cessationDate: '',
                                                activityRestartDate: '',
                                                lastUpdateDate: '15/03/2024',
                                                legalRepresentatives: null,
                                                cancellationReason: null,
                                                queryDate: '2024-04-22T10:00:00.000Z',
                                                establishments: [{
                                                    number: '001',
                                                    name: 'EMPRESA EJEMPLO S.A.',
                                                    address: 'AV. AMAZONAS Y NACIONES UNIDAS',
                                                    status: 'ABIERTO',
                                                    type: 'MAT',
                                                    isHeadquarters: true,
                                                }],
                                            }],
                                        },
                                    },
                                    'Sin datos': {
                                        value: {
                                            code: 1,
                                            message: 'No se encontraron datos para el RUC: 1234567890001',
                                            result: [],
                                        },
                                    },
                                },
                            },
                        },
                    },
                    400: {
                        description: 'RUC inválido o ausente',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/ErrorResponse' },
                                examples: {
                                    'RUC ausente': {
                                        value: { code: -1, message: "El parámetro 'ruc' es requerido", result: [] },
                                    },
                                    'RUC inválido': {
                                        value: { code: -1, message: 'El RUC ingresado no es válido', result: [] },
                                    },
                                },
                            },
                        },
                    },
                    401: { $ref: '#/components/responses/Unauthorized' },
                    500: {
                        description: 'Error interno o del servicio SRI',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/ErrorResponse' },
                                example: { code: -1, message: 'Error al consultar SRI: timeout', result: [] },
                            },
                        },
                    },
                },
            },
        },
        '/health': {
            get: {
                summary: 'Health check',
                description: 'Verifica que el servidor esté operativo.',
                tags: ['Sistema'],
                security: [],
                responses: {
                    200: {
                        description: 'Servidor operativo',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/ResponseBase' },
                                example: {
                                    code: 1,
                                    message: 'OK',
                                    result: [{ timestamp: '2024-04-22T10:00:00.000Z', version: '1.0.0', services: ['SRI'] }],
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};
