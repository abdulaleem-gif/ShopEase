const createError = require('./createError');

function validateId(value, message = 'Invalid ID') {

    if (
        (typeof value !== 'number' &&
         typeof value !== 'string') ||
        !/^[1-9]\d*$/.test(String(value))
    ) {
        throw createError(message, 400);
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id > 2147483647) {
        throw createError(message, 400);
    }

    return id;
}

module.exports = validateId;