export function validateRUC(ruc) {
    if (!/^\d{13}$/.test(ruc)) return false;

    const province = parseInt(ruc.substring(0, 2));
    if (province < 1 || province > 24) return false;

    const thirdDigit = parseInt(ruc[2]);

    if (thirdDigit <= 5) return validateNaturalPerson(ruc);
    if (thirdDigit === 6) return validatePublicEntity(ruc);
    if (thirdDigit === 9) return validatePrivateEntity(ruc);

    return false;
}

function validateNaturalPerson(ruc) {
    const coefficients = [2, 1, 2, 1, 2, 1, 2, 1, 2];
    const verifier = parseInt(ruc[9]);
    const sum = coefficients.reduce((acc, coeff, i) => {
        let val = parseInt(ruc[i]) * coeff;
        if (val > 9) val -= 9;
        return acc + val;
    }, 0);
    return (10 - (sum % 10)) % 10 === verifier && parseInt(ruc.substring(10)) >= 1;
}

function validatePublicEntity(ruc) {
    const coefficients = [3, 2, 7, 6, 5, 4, 3, 2];
    const verifier = parseInt(ruc[8]);
    const sum = coefficients.reduce((acc, coeff, i) => acc + parseInt(ruc[i]) * coeff, 0);
    let computed = 11 - (sum % 11);
    if (computed === 11) computed = 0;
    if (computed === 10) return false;
    return computed === verifier && parseInt(ruc.substring(9)) >= 1;
}

function validatePrivateEntity(ruc) {
    const coefficients = [4, 3, 2, 7, 6, 5, 4, 3, 2];
    const verifier = parseInt(ruc[9]);
    const sum = coefficients.reduce((acc, coeff, i) => acc + parseInt(ruc[i]) * coeff, 0);
    let computed = 11 - (sum % 11);
    if (computed === 11) computed = 0;
    if (computed === 10) return false;
    return computed === verifier && parseInt(ruc.substring(10)) >= 1;
}
