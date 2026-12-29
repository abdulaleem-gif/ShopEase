
const productService = require('../services/productService');

async function getAllProducts(req, res, next) {
    try {
        const filters = {
            category_id: req.query.category_id
                ? Number(req.query.category_id)
                : undefined,
            search: req.query.search
        };

        const products = await productService.getAllProducts(filters);
        res.status(200).json(products);
    } catch (error) {
        next(error);
    }
}

async function getProductById(req, res, next) {
    try {
        const product_id = Number(req.params.id);
        const product = await productService.getProductById(product_id);

        res.status(200).json(product);
    } catch (error) {
        next(error);
    }
}

async function createProduct(req, res, next) {
    try {
        const product = await productService.createProduct(req.body);

        res.status(201).json(product);
    } catch (error) {
        next(error);
    }
}

async function updateProduct(req, res, next) {
    try {
        const product_id = Number(req.params.id);
        const product = await productService.updateProduct(
            product_id,
            req.body
        );

        res.status(200).json(product);
    } catch (error) {
        next(error);
    }
}

async function deleteProduct(req, res, next) {
    try {
        const product_id = Number(req.params.id);
        await productService.deleteProduct(product_id);

        res.status(200).json({
            message: 'Product deleted successfully'
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
