
const { test } = require('node:test');
const assert = require('node:assert/strict');

const discountService = require('../services/discountService');
const discountRepository = require('../repositories/discountRepository');
const productRepository = require('../repositories/productRepository');

const ADMIN_ID = 1;

const validDiscount = {
    product_id: 1,
    discount_type: 'percentage',
    discount_value: 20,
    start_date: '2026-12-01T00:00:00.000Z',
    end_date: '2027-01-01T00:00:00.000Z'
};

const ownedProduct = {
    product_id: 1,
    owner_admin_id: ADMIN_ID
};

const ownedDiscount = {
    discount_id: 1,
    product_id: 1,
    discount_type: 'percentage',
    discount_value: 20,
    start_date: new Date('2026-12-01T00:00:00.000Z'),
    end_date: new Date('2027-01-01T00:00:00.000Z'),
    is_active: true,
    products: {
        owner_admin_id: ADMIN_ID
    }
};

// Test 1: Get active discounts
test('Get active discounts', async (t) => {
    const discounts = [
        { discount_id: 1, discount_type: 'percentage', discount_value: 20 }
    ];

    const findActive = t.mock.method(
        discountRepository,
        'findActive',
        async () => discounts
    );

    const result = await discountService.getActiveDiscounts();

    assert.deepEqual(result, discounts);
    assert.equal(findActive.mock.callCount(), 1);
});

// Test 2: Create valid percentage discount
test('Create a valid percentage discount', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ownedProduct
    );

    const createDiscount = t.mock.method(
        discountRepository,
        'createDiscount',
        async (data) => ({ discount_id: 1, ...data })
    );

    const result = await discountService.createDiscount(
        validDiscount,
        ADMIN_ID
    );

    assert.equal(result.product_id, 1);
    assert.equal(result.discount_type, 'percentage');
    assert.equal(result.discount_value, 20);
    assert.ok(result.start_date instanceof Date);
    assert.ok(result.end_date instanceof Date);
    assert.equal(createDiscount.mock.callCount(), 1);
});

// Test 3: Create valid fixed discount
test('Create a valid fixed discount', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ownedProduct
    );

    const createDiscount = t.mock.method(
        discountRepository,
        'createDiscount',
        async (data) => ({ discount_id: 2, ...data })
    );

    const result = await discountService.createDiscount({
        ...validDiscount,
        discount_type: 'fixed',
        discount_value: 15
    }, ADMIN_ID);

    assert.equal(result.discount_type, 'fixed');
    assert.equal(result.discount_value, 15);
    assert.equal(createDiscount.mock.callCount(), 1);
});

// Test 4: Reject invalid discount type
test('Reject invalid discount type', async (t) => {
    const createDiscount = t.mock.method(
        discountRepository,
        'createDiscount',
        async () => assert.fail('Discount should not be created')
    );

    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            discount_type: 'invalid'
        }, ADMIN_ID),
        { message: 'Discount type must be percentage or fixed', status: 400 }
    );

    assert.equal(createDiscount.mock.callCount(), 0);
});

// Test 5: Reject zero discount value
test('Reject zero discount value', async () => {
    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            discount_value: 0
        }, ADMIN_ID),
        { message: 'Discount value must be greater than zero', status: 400 }
    );
});

// Test 6: Reject negative discount value
test('Reject negative discount value', async () => {
    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            discount_value: -10
        }, ADMIN_ID),
        { message: 'Discount value must be greater than zero', status: 400 }
    );
});

// Test 7: Reject percentage greater than 100
test('Reject percentage discount greater than 100', async () => {
    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            discount_value: 101
        }, ADMIN_ID),
        {
            message: 'Percentage discount cannot exceed 100',
            status: 400
        }
    );
});

// Test 8: Reject invalid discount dates
test('Reject invalid discount dates', async () => {
    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            start_date: 'invalid-date'
        }, ADMIN_ID),
        { message: 'Invalid start date', status: 400 }
    );
});

// Test 9: Reject end date before start date
test('Reject end date before start date', async () => {
    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            start_date: '2027-01-01T00:00:00.000Z',
            end_date: '2026-12-01T00:00:00.000Z'
        }, ADMIN_ID),
        {
            message: 'End date must be later than start date',
            status: 400
        }
    );
});

// Test 10: Reject discount for missing product
test('Reject discount for missing product', async (t) => {
    const createDiscount = t.mock.method(
        discountRepository,
        'createDiscount',
        async () => assert.fail('Discount should not be created')
    );

    t.mock.method(productRepository, 'findById', async () => null);

    await assert.rejects(
        discountService.createDiscount(validDiscount, ADMIN_ID),
        { message: 'Product not found or access denied', status: 404 }
    );

    assert.equal(createDiscount.mock.callCount(), 0);
});

// Test 11: Reject invalid product ID
test('Reject invalid product ID', async (t) => {
    const findProduct = t.mock.method(
        productRepository,
        'findById',
        async () => null
    );

    await assert.rejects(
        discountService.createDiscount({
            ...validDiscount,
            product_id: 'abc'
        }, ADMIN_ID),
        { message: 'Invalid product ID', status: 400 }
    );

    assert.equal(findProduct.mock.callCount(), 0);
});

// Test 12: Reject creating discount for another admin's product
test('Reject discount for a product owned by another admin', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ({
            product_id: 1,
            owner_admin_id: 2
        })
    );

    const createDiscount = t.mock.method(
        discountRepository,
        'createDiscount',
        async () => assert.fail('Discount should not be created')
    );

    await assert.rejects(
        discountService.createDiscount(validDiscount, ADMIN_ID)
    );

    assert.equal(createDiscount.mock.callCount(), 0);
});

// Test 13: Reject updating missing discount
test('Reject updating missing discount', async (t) => {
    t.mock.method(discountRepository, 'findById', async () => null);

    await assert.rejects(
        discountService.updateDiscount(99, {
            discount_value: 10
        }, ADMIN_ID),
        { message: 'Discount not found', status: 404 }
    );
});

// Test 14: Update valid discount
test('Update a valid discount', async (t) => {
    t.mock.method(
        discountRepository,
        'findById',
        async () => ownedDiscount
    );

    const updateDiscount = t.mock.method(
        discountRepository,
        'updateDiscount',
        async (id, data) => ({ discount_id: id, ...data })
    );

    const result = await discountService.updateDiscount(1, {
        discount_value: 30,
        is_active: false
    }, ADMIN_ID);

    assert.equal(result.discount_value, 30);
    assert.equal(result.is_active, false);
    assert.equal(updateDiscount.mock.callCount(), 1);
});

// Test 15: Reject updating another admin's discount
test('Reject updating a discount for another admin', async (t) => {
    t.mock.method(
        discountRepository,
        'findById',
        async () => ({
            ...ownedDiscount,
            products: { owner_admin_id: 2 }
        })
    );

    const updateDiscount = t.mock.method(
        discountRepository,
        'updateDiscount',
        async () => assert.fail('Discount should not be updated')
    );

    await assert.rejects(
        discountService.updateDiscount(1, {
            discount_value: 30
        }, ADMIN_ID)
    );

    assert.equal(updateDiscount.mock.callCount(), 0);
});

// Test 16: Reject invalid discount ID when updating
test('Reject invalid discount ID when updating', async (t) => {
    const findDiscount = t.mock.method(
        discountRepository,
        'findById',
        async () => null
    );

    await assert.rejects(
        discountService.updateDiscount('abc', {
            discount_value: 10
        }, ADMIN_ID),
        { message: 'Invalid discount ID', status: 400 }
    );

    assert.equal(findDiscount.mock.callCount(), 0);
});

// Test 17: Reject invalid is_active value
test('Reject non-boolean is_active value', async (t) => {
    t.mock.method(
        discountRepository,
        'findById',
        async () => ownedDiscount
    );

    await assert.rejects(
        discountService.updateDiscount(1, {
            is_active: 'false'
        }, ADMIN_ID),
        { message: 'is_active must be a boolean', status: 400 }
    );
});

// Test 18: Reject deleting missing discount
test('Reject deleting missing discount', async (t) => {
    t.mock.method(discountRepository, 'findById', async () => null);

    await assert.rejects(
        discountService.deleteDiscount(99, ADMIN_ID),
        { message: 'Discount not found', status: 404 }
    );
});

// Test 19: Delete existing discount
test('Delete an existing discount', async (t) => {
    t.mock.method(
        discountRepository,
        'findById',
        async () => ownedDiscount
    );

    const deleteDiscount = t.mock.method(
        discountRepository,
        'deleteDiscount',
        async () => ({ discount_id: 1 })
    );

    const result = await discountService.deleteDiscount(1, ADMIN_ID);

    assert.equal(result.discount_id, 1);
    assert.equal(deleteDiscount.mock.callCount(), 1);
});

// Test 20: Reject deleting another admin's discount
test('Reject deleting a discount for another admin', async (t) => {
    t.mock.method(
        discountRepository,
        'findById',
        async () => ({
            ...ownedDiscount,
            products: { owner_admin_id: 2 }
        })
    );

    const deleteDiscount = t.mock.method(
        discountRepository,
        'deleteDiscount',
        async () => assert.fail('Discount should not be deleted')
    );

    await assert.rejects(
        discountService.deleteDiscount(1, ADMIN_ID)
    );

    assert.equal(deleteDiscount.mock.callCount(), 0);
});
