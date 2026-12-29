const prisma = require('./prismaClient');

function findAll() {
    return prisma.categories.findMany({
        orderBy: {
            category_id: 'asc'
        }
    });
}

function findById(category_id) {
    return prisma.categories.findUnique({
        where: { category_id }
    });
}

function createCategory(data) {
    return prisma.categories.create({
        data
    });
}

function updateCategory(category_id, data) {
    return prisma.categories.update({
        where: { category_id },
        data
    });
}

function countProducts(category_id) {
    return prisma.products.count({
        where: { category_id }
    });
}

function deleteCategory(category_id) {
    return prisma.categories.delete({
        where: { category_id }
    });
}

module.exports = {
    findAll,
    findById,
    createCategory,
    updateCategory,
    countProducts,
    deleteCategory
};