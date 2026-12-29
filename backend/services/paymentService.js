const mockCardProvider = require('./mockCardProvider');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function preparePayment(input = {}) {

    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw createError('Invalid payment data', 400);
    }

    const payment_method =
        input.payment_method === undefined
            ? 'cash_on_delivery'
            : input.payment_method;

    // Cash on delivery
    if (payment_method === 'cash_on_delivery') {

        if (input.simulation_result !== undefined) {
            throw createError('Invalid simulation result', 400);
        }

        return {
            payment_method,
            payment_status: 'pending',
            provider_transaction_reference: null,
            payment_date: null
        };
    }

    // Simulated credit card
    if (payment_method === 'credit_card') {

        const simulationResult =
            input.simulation_result ?? 'success';

        if (!['success', 'failure'].includes(simulationResult)) {
            throw createError('Invalid simulation result', 400);
        }

        const result = mockCardProvider.processPayment(
            simulationResult
        );

        if (!result.success) {
            throw createError('Simulated payment declined', 402);
        }

        return {
            payment_method,
            payment_status: 'paid',
            provider_transaction_reference: result.reference,
            payment_date: new Date()
        };
    }

    throw createError('Invalid payment method', 400);
}

module.exports = { preparePayment };

