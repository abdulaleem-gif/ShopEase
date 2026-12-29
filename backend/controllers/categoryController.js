const categoryService = require('../services/categoryService');

async function getAll(req, res, next) {
    try {
        const categories = await categoryService.getAllCategories();

        return res.status(200).json({ categories });
    } catch (error) {
        next(error);
    }
}

async function getById(req, res, next) {
    try {
        const category = await categoryService.getCategoryById(
            req.params.id
        );

        return res.status(200).json({ category });
    } catch (error) {
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function create(req, res, next) {
    try {
        const category = await categoryService.createCategory(req.body);

        return res.status(201).json({
            message: 'Category created successfully',
            category
        });
    } catch (error) {
        if (error.status === 400 || error.status === 409) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function update(req, res, next) {
    try {
        const category = await categoryService.updateCategory(
            req.params.id,
            req.body
        );

        return res.status(200).json({
            message: 'Category updated successfully',
            category
        });
    } catch (error) {
        if ([400, 404, 409].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

async function remove(req, res, next) {
    try {
        await categoryService.deleteCategory(req.params.id);

        return res.status(200).json({
            message: 'Category deleted successfully'
        });
    } catch (error) {
        if ([400, 404, 409].includes(error.status)) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        next(error);
    }
}

module.exports = {
    getAll,
    getById,
    create,
    update,
    remove
};