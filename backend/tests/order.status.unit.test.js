const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
    isValidStatus,
    canTransition
} = require('../services/orderStatus');

// Test 1: Valid statuses
test('Accept valid order statuses', () => {

    const statuses = [
        'pending',
        'confirmed',
        'shipped',
        'delivered',
        'cancelled'
    ];

    for (const status of statuses) {
        assert.equal(isValidStatus(status), true);
    }
});

// Test 2: Valid transitions
test('Allow valid order status transitions', () => {

    const transitions = [
        ['pending', 'confirmed'],
        ['pending', 'cancelled'],
        ['confirmed', 'shipped'],
        ['confirmed', 'cancelled'],
        ['shipped', 'delivered']
    ];

    for (const [current, next] of transitions) {
        assert.equal(canTransition(current, next), true);
    }
});

// Test 3: Invalid transitions
test('Reject invalid order status transitions', () => {

    const transitions = [
        ['pending', 'delivered'],
        ['confirmed', 'delivered'],
        ['shipped', 'confirmed'],
        ['shipped', 'cancelled'],
        ['pending', 'pending'],
        ['delivered', 'cancelled'],
        ['cancelled', 'confirmed']
    ];

    for (const [current, next] of transitions) {
        assert.equal(canTransition(current, next), false);
    }
});

// Test 4: Unknown statuses
test('Reject unknown order statuses', () => {

    assert.equal(isValidStatus('unknown'), false);
    assert.equal(isValidStatus(null), false);
    assert.equal(canTransition('unknown', 'pending'), false);
    assert.equal(canTransition('pending', 'unknown'), false);
});