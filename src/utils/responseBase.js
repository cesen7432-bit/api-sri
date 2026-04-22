export const responseBase = {
    success: (message, result = []) => ({
        code: 1,
        message,
        result: Array.isArray(result) ? result : [result],
    }),
    empty: (message = 'No se encontraron datos') => ({
        code: 1,
        message,
        result: [],
    }),
    error: (message = 'Ocurrió un error inesperado') => ({
        code: -1,
        message,
        result: [],
    }),
};
