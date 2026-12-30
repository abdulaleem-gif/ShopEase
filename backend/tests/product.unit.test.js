
const { test } = require('node:test');
const assert = require('node:assert/strict');

const productService = require('../services/productService');
const productRepository = require('../repositories/productRepository');

const ADMIN_ID = 1;

// Test 1: Get all products
test('Get all products', async (t) => {
    const products = [
        { product_id: 1, product_name: 'Laptop', price: 1000 },
        { product_id: 2, product_name: 'Phone', price: 500 }
    ];

    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => products
    );

    const result = await productService.getAllProducts({});

    assert.deepEqual(result, products);
    assert.equal(findAll.mock.callCount(), 1);
});

// Test 2: Get product by ID
test('Get product by ID', async (t) => {
    const product = {
        product_id: 1,
        product_name: 'Laptop'
    };

    t.mock.method(productRepository, 'findById', async () => product);

    const result = await productService.getProductById(1);

    assert.deepEqual(result, product);
});

// Test 3: Reject invalid product ID
test('Reject invalid product ID', async (t) => {
    const findById = t.mock.method(
        productRepository,
        'findById',
        async () => null
    );

    await assert.rejects(
        productService.getProductById('abc'),
        { message: 'Invalid product ID', status: 400 }
    );

    assert.equal(findById.mock.callCount(), 0);
});

// Test 4: Reject product that does not exist
test('Reject missing product', async (t) => {
    t.mock.method(productRepository, 'findById', async () => null);

    await assert.rejects(
        productService.getProductById(99),
        { message: 'Product not found', status: 404 }
    );
});

// Test 5: Create valid product
test('Create a valid product', async (t) => {
    t.mock.method(
        productRepository,
        'findCategoryById',
        async () => ({ category_id: 1 })
    );

    const createProduct = t.mock.method(
        productRepository,
        'createProduct',
        async (data) => ({
            product_id: 1,
            ...data
        })
    );

    const result = await productService.createProduct({
        product_name: ' Laptop ',
        description: ' Computer ',
        price: '1000',
        stock_quantity: '5',
        category_id: '1'
    }, ADMIN_ID);

    assert.equal(result.product_name, 'Laptop');
    assert.equal(result.price, 1000);
    assert.equal(result.stock_quantity, 5);
    assert.equal(result.category_id, 1);
    assert.equal(result.owner_admin_id, ADMIN_ID);
    assert.equal(createProduct.mock.callCount(), 1);
});

// Test 6: Reject empty product name
test('Reject empty product name', async () => {
    await assert.rejects(
        productService.createProduct({
            product_name: ' ',
            price: 100,
            stock_quantity: 5,
            category_id: 1
        }, ADMIN_ID),
        { message: 'Product name is required', status: 400 }
    );
});

// Test 7: Reject invalid price
test('Reject invalid product price', async () => {
    await assert.rejects(
        productService.createProduct({
            product_name: 'Laptop',
            price: 0,
            stock_quantity: 5,
            category_id: 1
        }, ADMIN_ID),
        { message: 'Price must be greater than zero', status: 400 }
    );
});

// Test 8: Reject negative stock
test('Reject negative stock quantity', async () => {
    await assert.rejects(
        productService.createProduct({
            product_name: 'Laptop',
            price: 100,
            stock_quantity: -5,
            category_id: 1
        }, ADMIN_ID),
        {
            message: 'Stock quantity must be a non-negative integer',
            status: 400
        }
    );
});

// Test 9: Reject missing category
test('Reject missing category', async (t) => {
    const findCategoryById = t.mock.method(
        productRepository,
        'findCategoryById',
        async () => null
    );

    const createProduct = t.mock.method(
        productRepository,
        'createProduct',
        async () => assert.fail('Product should not be created')
    );

    await assert.rejects(
        productService.createProduct({
            product_name: 'Laptop',
            price: 100,
            stock_quantity: 5,
            category_id: 1
        }, ADMIN_ID),
        { message: 'Category not found', status: 404 }
    );

    assert.equal(findCategoryById.mock.callCount(), 1);
    assert.equal(createProduct.mock.callCount(), 0);
});

// Test 10: Reject updating missing product
test('Reject updating a missing product', async (t) => {
    t.mock.method(productRepository, 'findById', async () => null);

    await assert.rejects(
        productService.updateProduct(99, {
            product_name: 'New Laptop'
        }, ADMIN_ID),
        { message: 'Product not found or access denied', status: 404 }
    );
});

// Test 11: Update valid product
test('Update a valid product', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ({
            product_id: 1,
            owner_admin_id: ADMIN_ID
        })
    );

    const updateProduct = t.mock.method(
        productRepository,
        'updateProduct',
        async (id, data) => ({
            product_id: id,
            ...data
        })
    );

    const result = await productService.updateProduct(1, {
        product_name: ' New Laptop ',
        price: 1200
    }, ADMIN_ID);

    assert.equal(result.product_name, 'New Laptop');
    assert.equal(result.price, 1200);
    assert.equal(updateProduct.mock.callCount(), 1);
});

// Test 12: Reject updating another admin's product
test('Reject updating a product owned by another admin', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ({
            product_id: 1,
            owner_admin_id: 2
        })
    );

    const updateProduct = t.mock.method(
        productRepository,
        'updateProduct',
        async () => assert.fail('Product should not be updated')
    );

    await assert.rejects(
        productService.updateProduct(1, {
            product_name: 'Hacked Laptop'
        }, ADMIN_ID)
    );

    assert.equal(updateProduct.mock.callCount(), 0);
});

// Test 13: Reject deleting missing product
test('Reject deleting a missing product', async (t) => {
    t.mock.method(productRepository, 'findById', async () => null);

    await assert.rejects(
        productService.deleteProduct(99, ADMIN_ID),
        { message: 'Product not found or access denied', status: 404 }
    );
});

// Test 14: Delete existing product
test('Delete an existing product', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ({
            product_id: 1,
            owner_admin_id: ADMIN_ID
        })
    );

    const deactivateProduct = t.mock.method(
        productRepository,
        'deactivateProduct',
        async () => ({ product_id: 1, is_active: false })
    );

    const result = await productService.deleteProduct(1, ADMIN_ID);

    assert.equal(result.is_active, false);
    assert.equal(deactivateProduct.mock.callCount(), 1);
});

// Test 15: Reject deleting another admin's product
test('Reject deleting a product owned by another admin', async (t) => {
    t.mock.method(
        productRepository,
        'findById',
        async () => ({
            product_id: 1,
            owner_admin_id: 2
        })
    );

    const deactivateProduct = t.mock.method(
        productRepository,
        'deactivateProduct',
        async () => assert.fail('Product should not be deleted')
    );

    await assert.rejects(
        productService.deleteProduct(1, ADMIN_ID)
    );

    assert.equal(deactivateProduct.mock.callCount(), 0);
});

// Test 16: Search products by name
test('Search products by name', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => [{ product_id: 1, product_name: 'Laptop' }]
    );

    const result = await productService.getAllProducts({
        search: 'Laptop'
    });

    assert.equal(result[0].product_name, 'Laptop');
    assert.deepEqual(findAll.mock.calls[0].arguments[0], {
        search: 'Laptop'
    });
});

// Test 17: Filter products by category
test('Filter products by category', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await productService.getAllProducts({ category_id: '2' });

    assert.deepEqual(findAll.mock.calls[0].arguments[0], {
        category_id: 2
    });
});

// Test 18: Filter products by price range
test('Filter products by minimum and maximum price', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await productService.getAllProducts({
        min_price: '100',
        max_price: '500'
    });

    assert.deepEqual(findAll.mock.calls[0].arguments[0], {
        min_price: 100,
        max_price: 500
    });
});

// Test 19: Combine search and filters
test('Combine product search and filters', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await productService.getAllProducts({
        search: 'Phone',
        category_id: '3',
        min_price: '200',
        max_price: '800'
    });

    assert.deepEqual(findAll.mock.calls[0].arguments[0], {
        search: 'Phone',
        category_id: 3,
        min_price: 200,
        max_price: 800
    });
});

// Test 20: Ignore empty search
test('Treat empty search as no search filter', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await productService.getAllProducts({ search: '   ' });

    assert.deepEqual(findAll.mock.calls[0].arguments[0], {});
});

// Test 21: Return empty results when no products match
test('Return empty array when no products match search', async (t) => {
    t.mock.method(productRepository, 'findAll', async () => []);

    const result = await productService.getAllProducts({
        search: 'NonExistingProduct'
    });

    assert.deepEqual(result, []);
});

// Test 22: Reject invalid category filter
test('Reject invalid category filter', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await assert.rejects(
        productService.getAllProducts({ category_id: 'abc' }),
        { message: 'Invalid category ID', status: 400 }
    );

    assert.equal(findAll.mock.callCount(), 0);
});

// Test 23: Reject negative minimum price
test('Reject negative minimum price', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await assert.rejects(
        productService.getAllProducts({ min_price: '-10' }),
        {
            message: 'Minimum price must be a non-negative number',
            status: 400
        }
    );

    assert.equal(findAll.mock.callCount(), 0);
});

// Test 24: Reject invalid maximum price
test('Reject invalid maximum price', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await assert.rejects(
        productService.getAllProducts({ max_price: 'abc' }),
        {
            message: 'Maximum price must be a non-negative number',
            status: 400
        }
    );

    assert.equal(findAll.mock.callCount(), 0);
});

// Test 25: Reject invalid price range
test('Reject minimum price greater than maximum price', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await assert.rejects(
        productService.getAllProducts({
            min_price: '500',
            max_price: '100'
        }),
        {
            message: 'Minimum price cannot exceed maximum price',
            status: 400
        }
    );

    assert.equal(findAll.mock.callCount(), 0);
});

// Test 26: Reject non-text search
test('Reject non-text search query', async (t) => {
    const findAll = t.mock.method(
        productRepository,
        'findAll',
        async () => []
    );

    await assert.rejects(
        productService.getAllProducts({ search: 123 }),
        { message: 'Search must be text', status: 400 }
    );

    assert.equal(findAll.mock.callCount(), 0);
});
