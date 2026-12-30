const { randomUUID } = require('node:crypto');

function processPayment(simulationResult = 'success') {

    if (simulationResult === 'failure') {
        return { success: false };
    }

    return {
        success: true,
        reference: `SIM-${randomUUID()}`
    };
}

module.exports = { processPayment };

