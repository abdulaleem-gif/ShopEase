const categoryRepository = require('../repositories/categoryRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// Validate category ID
function validateId(id) {
    const category_id = Number(id);

    if (
        !Number.isSafeInteger(category_id) ||
        category_id <= 0
    ) {
        throw createError('Invalid category ID', 400);
    }

    return category_id;
}

// Validate category data
function validateCategory(input) {
    const category_name =
        typeof input?.category_name === 'string'
            ? input.category_name.trim()
            : '';

    if (!category_name || category_name.length > 100) {
        throw createError('Invalid category name', 400);
    }

    let description = null;

    if (input?.description !== undefined && input?.description !== null) {
        if (typeof input.description !== 'string') {
            throw createError('Invalid category description', 400);
        }

        description = input.description.trim() || null;
    }

    return {
        category_name,
        description
    };
}

// Get all categories
async function getAllCategories() {
    return categoryRepository.findAll();
}

// Get one category
async function getCategoryById(id) {
    const category_id = validateId(id);

    const category = await categoryRepository.findById(category_id);

    if (!category) {
        throw createError('Category not found', 404);
    }

    return category;
}

// Create category
async function createCategory(input) {
    const data = validateCategory(input);

    try {
        return await categoryRepository.createCategory(data);
    } catch (error) {
        if (error.code === 'P2002') {
            throw createError('Category name already exists', 409);
        }

        throw error;
    }
}

// Update category
async function updateCategory(id, input) {
    const category_id = validateId(id);
    const data = validateCategory(input);

    try {
        return await categoryRepository.updateCategory(
            category_id,
            data
        );
    } catch (error) {
        if (error.code === 'P2002') {
            throw createError('Category name already exists', 409);
        }

        if (error.code === 'P2025') {
            throw createError('Category not found', 404);
        }

        throw error;
    }
}

// Delete category
async function deleteCategory(id) {
    const category_id = validateId(id);

    const category = await categoryRepository.findById(category_id);

    if (!category) {
        throw createError('Category not found', 404);
    }

    const productCount =
        await categoryRepository.countProducts(category_id);

    if (productCount > 0) {
        throw createError(
            'Cannot delete a category that contains products',
            409
        );
    }

    await categoryRepository.deleteCategory(category_id);
}

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};