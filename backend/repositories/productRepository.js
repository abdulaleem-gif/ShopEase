
const prisma = require('./prismaClient');

const productInclude = {
    categories: {
        select: {
            category_id: true,
            category_name: true
        }
    }
};

function findAll(filters = {}) {
    const where = { is_active: true };

    if (filters.category_id) {
        where.category_id = filters.category_id;
    }

    if (filters.search) {
        where.OR = [
            {
                product_name: {
                    contains: filters.search,
                    mode: 'insensitive'
                }
            },
            {
                description: {
                    contains: filters.search,
                    mode: 'insensitive'
                }
            }
        ];
    }

    return prisma.products.findMany({
        where,
        include: productInclude,
        orderBy: { product_id: 'asc' }
    });
}

function findById(product_id) {
    return prisma.products.findFirst({
        where: { product_id, is_active: true },
        include: productInclude
    });
}

function findCategoryById(category_id) {
    return prisma.categories.findUnique({
        where: { category_id }
    });
}

function createProduct(data) {
    return prisma.products.create({
        data,
        include: productInclude
    });
}

function updateProduct(product_id, data) {
    return prisma.products.update({
        where: { product_id },
        data,
        include: productInclude
    });
}

function deactivateProduct(product_id) {
    return prisma.products.update({
        where: { product_id },
        data: { is_active: false }
    });
}

module.exports = {
    findAll,
    findById,
    findCategoryById,
    createProduct,
    updateProduct,
    deactivateProduct
};
