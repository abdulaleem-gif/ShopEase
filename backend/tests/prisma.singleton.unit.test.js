const { test } = require('node:test');
const assert = require('node:assert/strict');

test('PrismaClient uses a shared singleton instance', () => {

    const firstInstance = require('../repositories/prismaClient');

    const secondInstance = require('../repositories/prismaClient');

    assert.strictEqual(firstInstance, secondInstance);
});