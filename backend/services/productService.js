
const productRepository = require('../repositories/productRepository');

function createError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

async function getAllProducts(filters) {
    return productRepository.findAll(filters);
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

async function createProduct(data) {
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
        throw createError(
            'Stock quantity must be a non-negative integer',
            400
        );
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
        category_id: Number(data.category_id)
    });
}

async function updateProduct(product_id, data) {
    if (!Number.isInteger(Number(product_id)) || Number(product_id) <= 0) {
        throw createError('Invalid product ID', 400);
    }

    const existingProduct = await productRepository.findById(
        Number(product_id)
    );

    if (!existingProduct) {
        throw createError('Product not found', 404);
    }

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
            throw createError(
                'Stock quantity must be a non-negative integer',
                400
            );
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

    return productRepository.updateProduct(
        Number(product_id),
        updateData
    );
}

async function deleteProduct(product_id) {
    if (!Number.isInteger(Number(product_id)) || Number(product_id) <= 0) {
        throw createError('Invalid product ID', 400);
    }

    const product = await productRepository.findById(Number(product_id));

    if (!product) {
        throw createError('Product not found', 404);
    }

    return productRepository.deactivateProduct(Number(product_id));
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
