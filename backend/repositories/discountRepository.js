
const prisma = require('./prismaClient');

const discountInclude = {
    products: {
        select: {
            product_id: true,
            product_name: true,
            price: true,
            owner_admin_id: true
        }
    }
};

function findActive() {
    return prisma.discounts.findMany({
        where: {
            is_active: true,
            start_date: { lte: new Date() },
            end_date: { gte: new Date() },
            products: {
                is_active: true
            }
        },
        include: discountInclude
    });
}

function findById(discount_id) {
    return prisma.discounts.findUnique({
        where: { discount_id },
        include: discountInclude
    });
}

function createDiscount(data) {
    return prisma.discounts.create({
        data,
        include: discountInclude
    });
}

function updateDiscount(discount_id, data) {
    return prisma.discounts.update({
        where: { discount_id },
        data,
        include: discountInclude
    });
}

function deleteDiscount(discount_id) {
    return prisma.discounts.delete({
        where: { discount_id }
    });
}

async function getAllDiscounts() {
    return prisma.discounts.findMany({
        include: {
            products: {
                select: {
                    product_id: true,
                    product_name: true,
                    price: true,
                    owner_admin_id: true
                }
            }
        },
        orderBy: { discount_id: 'desc' }
    });
}
module.exports = {
    getAllDiscounts,
    findActive,
    findById,
    createDiscount,
    updateDiscount,
    deleteDiscount
};
