
const productRepository = require('../repositories/productRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function validatePositiveInteger(value, message) {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
        throw createError(message, 400);
    }

    return id;
}

function validateAdminId(adminId) {
    return validatePositiveInteger(adminId, 'Invalid admin ID');
}

function checkOwnership(product, adminId) {
    if (!product || product.owner_admin_id !== adminId) {
        throw createError('Product not found or access denied', 404);
    }
}

function validatePriceFilter(value, fieldName) {
    if (
        value === null ||
        value === undefined ||
        (typeof value === 'string' && !value.trim())
    ) {
        throw createError(`${fieldName} must be a valid number`, 400);
    }

    const price = Number(value);

    if (!Number.isFinite(price) || price < 0) {
        throw createError(`${fieldName} must be a non-negative number`, 400);
    }

    return price;
}

async function getAllProducts(filters = {}) {
    if (!filters || typeof filters !== 'object' || Array.isArray(filters)) {
        throw createError('Invalid search parameters', 400);
    }

    const validatedFilters = {};

    if (filters.category_id !== undefined) {
        validatedFilters.category_id = validatePositiveInteger(
            filters.category_id,
            'Invalid category ID'
        );
    }

    if (filters.search !== undefined) {
        if (typeof filters.search !== 'string') {
            throw createError('Search must be text', 400);
        }

        const search = filters.search.trim();

        if (search) {
            validatedFilters.search = search;
        }
    }

    if (filters.min_price !== undefined) {
        validatedFilters.min_price = validatePriceFilter(
            filters.min_price,
            'Minimum price'
        );
    }

    if (filters.max_price !== undefined) {
        validatedFilters.max_price = validatePriceFilter(
            filters.max_price,
            'Maximum price'
        );
    }

    if (
        validatedFilters.min_price !== undefined &&
        validatedFilters.max_price !== undefined &&
        validatedFilters.min_price > validatedFilters.max_price
    ) {
        throw createError('Minimum price cannot exceed maximum price', 400);
    }

    return productRepository.findAll(validatedFilters);
}

async function getProductById(product_id) {
    if (!Number.isInteger(Number(product_id)) || Number(product_id) <= 0) {
        throw createError('Invalid product ID', 400);
    }

    const product = await productRepository.findById(Number(product_id));

    if (!product) {
        throw createError('Product not found', 404);
    }

    return product;
}

async function createProduct(data, adminId) {
    const ownerId = validateAdminId(adminId);

    if (!data.product_name || typeof data.product_name !== 'string' ||
        !data.product_name.trim()) {
        throw createError('Product name is required', 400);
    }

    if (data.price === undefined || data.price === null ||
        !Number.isFinite(Number(data.price)) || Number(data.price) <= 0) {
        throw createError('Price must be greater than zero', 400);
    }

    if (data.stock_quantity === undefined ||
        !Number.isInteger(Number(data.stock_quantity)) ||
        Number(data.stock_quantity) < 0) {
        throw createError('Stock quantity must be a non-negative integer', 400);
    }

    if (!data.category_id ||
        !Number.isInteger(Number(data.category_id)) ||
        Number(data.category_id) <= 0) {
        throw createError('Category is required', 400);
    }

    const category = await productRepository.findCategoryById(
        Number(data.category_id)
    );

    if (!category) {
        throw createError('Category not found', 404);
    }

    return productRepository.createProduct({
        product_name: data.product_name.trim(),
        description: data.description || null,
        price: Number(data.price),
        stock_quantity: Number(data.stock_quantity),
        category_id: Number(data.category_id),
        owner_admin_id: ownerId
    });
}

async function updateProduct(product_id, data, adminId) {
    const ownerId = validateAdminId(adminId);

    if (!Number.isInteger(Number(product_id)) || Number(product_id) <= 0) {
        throw createError('Invalid product ID', 400);
    }

    const existingProduct = await productRepository.findById(
        Number(product_id)
    );

    checkOwnership(existingProduct, ownerId);

    const updateData = {};

    if (data.product_name !== undefined) {
        if (typeof data.product_name !== 'string' ||
            !data.product_name.trim()) {
            throw createError('Product name cannot be empty', 400);
        }

        updateData.product_name = data.product_name.trim();
    }

    if (data.description !== undefined) {
        updateData.description = data.description;
    }

    if (data.price !== undefined) {
        if (!Number.isFinite(Number(data.price)) ||
            Number(data.price) <= 0) {
            throw createError('Price must be greater than zero', 400);
        }

        updateData.price = Number(data.price);
    }

    if (data.stock_quantity !== undefined) {
        if (!Number.isInteger(Number(data.stock_quantity)) ||
            Number(data.stock_quantity) < 0) {
            throw createError('Stock quantity must be a non-negative integer', 400);
        }

        updateData.stock_quantity = Number(data.stock_quantity);
    }

    if (data.category_id !== undefined) {
        if (!Number.isInteger(Number(data.category_id)) ||
            Number(data.category_id) <= 0) {
            throw createError('Invalid category ID', 400);
        }

        const category = await productRepository.findCategoryById(
            Number(data.category_id)
        );

        if (!category) {
            throw createError('Category not found', 404);
        }

        updateData.category_id = Number(data.category_id);
    }

    return productRepository.updateProduct(Number(product_id), updateData);
}

async function deleteProduct(product_id, adminId) {
    const ownerId = validateAdminId(adminId);

    if (!Number.isInteger(Number(product_id)) || Number(product_id) <= 0) {
        throw createError('Invalid product ID', 400);
    }

    const product = await productRepository.findById(Number(product_id));

    checkOwnership(product, ownerId);

    return productRepository.deactivateProduct(Number(product_id));
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
