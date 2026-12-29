const { test } = require('node:test');
const assert = require('node:assert/strict');

const categoryService = require('../services/categoryService');
const categoryRepository = require('../repositories/categoryRepository');

// Test 1: Get all categories
test('Get all categories', async (t) => {
    const categories = [
        { category_id: 1, category_name: 'Electronics' },
        { category_id: 2, category_name: 'Clothing' }
    ];

    const findAll = t.mock.method(
        categoryRepository,
        'findAll',
        async () => categories
    );

    const result = await categoryService.getAllCategories();

    assert.deepEqual(result, categories);
    assert.equal(findAll.mock.callCount(), 1);
});

// Test 2: Get category by ID
test('Get category by ID', async (t) => {
    const category = {
        category_id: 1,
        category_name: 'Electronics'
    };

    t.mock.method(
        categoryRepository,
        'findById',
        async () => category
    );

    const result = await categoryService.getCategoryById('1');

    assert.deepEqual(result, category);
});

// Test 3: Reject invalid category ID
test('Reject invalid category ID', async (t) => {
    const findById = t.mock.method(
        categoryRepository,
        'findById',
        async () => null
    );

    await assert.rejects(
        categoryService.getCategoryById('abc'),
        { message: 'Invalid category ID', status: 400 }
    );

    assert.equal(findById.mock.callCount(), 0);
});

// Test 4: Create a valid category
test('Create a valid category', async (t) => {
    const createCategory = t.mock.method(
        categoryRepository,
        'createCategory',
        async (data) => ({
            category_id: 1,
            ...data
        })
    );

    const result = await categoryService.createCategory({
        category_name: ' Electronics ',
        description: ' Electronic devices '
    });

    assert.equal(result.category_name, 'Electronics');
    assert.equal(result.description, 'Electronic devices');

    assert.equal(createCategory.mock.callCount(), 1);
});

// Test 5: Reject empty category name
test('Reject empty category name', async (t) => {
    const createCategory = t.mock.method(
        categoryRepository,
        'createCategory',
        async () => {
            assert.fail('Database should not be called');
        }
    );

    await assert.rejects(
        categoryService.createCategory({
            category_name: ''
        }),
        { message: 'Invalid category name', status: 400 }
    );

    assert.equal(createCategory.mock.callCount(), 0);
});

// Test 6: Reject duplicate category name
test('Reject duplicate category name', async (t) => {
    t.mock.method(
        categoryRepository,
        'createCategory',
        async () => {
            const error = new Error('Duplicate category');
            error.code = 'P2002';
            throw error;
        }
    );

    await assert.rejects(
        categoryService.createCategory({
            category_name: 'Electronics'
        }),
        {
            message: 'Category name already exists',
            status: 409
        }
    );
});

// Test 7: Reject updating a category that does not exist
test('Reject updating a missing category', async (t) => {
    t.mock.method(
        categoryRepository,
        'updateCategory',
        async () => {
            const error = new Error('Category not found');
            error.code = 'P2025';
            throw error;
        }
    );

    await assert.rejects(
        categoryService.updateCategory(99, {
            category_name: 'Electronics'
        }),
        {
            message: 'Category not found',
            status: 404
        }
    );
});

// Test 8: Prevent deleting a category containing products
test('Reject deleting a category containing products', async (t) => {
    t.mock.method(
        categoryRepository,
        'findById',
        async () => ({
            category_id: 1,
            category_name: 'Electronics'
        })
    );

    t.mock.method(
        categoryRepository,
        'countProducts',
        async () => 3
    );

    const deleteCategory = t.mock.method(
        categoryRepository,
        'deleteCategory',
        async () => {
            assert.fail('Category should not be deleted');
        }
    );

    await assert.rejects(
        categoryService.deleteCategory(1),
        {
            message: 'Cannot delete a category that contains products',
            status: 409
        }
    );

    assert.equal(deleteCategory.mock.callCount(), 0);
});

// Test 9: Successfully delete an empty category
test('Delete a category without products', async (t) => {
    t.mock.method(
        categoryRepository,
        'findById',
        async () => ({
            category_id: 1,
            category_name: 'Electronics'
        })
    );

    t.mock.method(
        categoryRepository,
        'countProducts',
        async () => 0
    );

    const deleteCategory = t.mock.method(
        categoryRepository,
        'deleteCategory',
        async () => ({ category_id: 1 })
    );

    await categoryService.deleteCategory(1);

    assert.equal(deleteCategory.mock.callCount(), 1);
});