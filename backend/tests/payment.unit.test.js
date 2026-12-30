const { test } = require('node:test');
const assert = require('node:assert/strict');

const paymentService = require('../services/paymentService');

// Test 1: Cash on delivery
test('Prepare cash on delivery payment', () => {

    const result = paymentService.preparePayment({
        payment_method: 'cash_on_delivery'
    });

    assert.equal(result.payment_method, 'cash_on_delivery');
    assert.equal(result.payment_status, 'pending');
    assert.equal(result.payment_date, null);
    assert.equal(result.provider_transaction_reference, null);
});

// Test 2: Default payment method
test('Use cash on delivery by default', () => {

    const result = paymentService.preparePayment();

    assert.equal(result.payment_method, 'cash_on_delivery');
    assert.equal(result.payment_status, 'pending');
});

// Test 3: Successful simulated payment
test('Process successful simulated card payment', () => {

    const result = paymentService.preparePayment({
        payment_method: 'credit_card',
        simulation_result: 'success'
    });

    assert.equal(result.payment_status, 'paid');

    assert.match(
        result.provider_transaction_reference,
        /^SIM-/
    );

    assert.ok(result.payment_date instanceof Date);
});

// Test 4: Failed simulated payment
test('Reject declined simulated card payment', () => {

    assert.throws(
        () => paymentService.preparePayment({
            payment_method: 'credit_card',
            simulation_result: 'failure'
        }),
        {
            status: 402,
            message: 'Simulated payment declined'
        }
    );
});

// Test 5: Invalid payment method
test('Reject invalid payment method', () => {

    assert.throws(
        () => paymentService.preparePayment({
            payment_method: 'unknown'
        }),
        {
            status: 400,
            message: 'Invalid payment method'
        }
    );
});

// Test 6: Invalid simulation result
test('Reject invalid simulation result', () => {

    assert.throws(
        () => paymentService.preparePayment({
            payment_method: 'credit_card',
            simulation_result: 'invalid'
        }),
        {
            status: 400,
            message: 'Invalid simulation result'
        }
    );
});

// Test 7: Invalid input
test('Reject invalid payment input', () => {

    assert.throws(
        () => paymentService.preparePayment(null),
        {
            status: 400,
            message: 'Invalid payment data'
        }
    );
});

// Test 8: Ignore client-supplied amount and status
test('Do not trust client payment amount or status', () => {

    const result = paymentService.preparePayment({
        payment_method: 'cash_on_delivery',
        amount: 0,
        payment_status: 'paid'
    });

    assert.equal(result.amount, undefined);
    assert.equal(result.payment_status, 'pending');
});

