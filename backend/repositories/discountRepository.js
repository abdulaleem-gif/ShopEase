const prisma = require('./prismaClient');

const discountInclude = {
    products: {
        select: {
            product_id: true,
            product_name: true,
            price: true
        }
    }
};

// Get discounts that are currently active
function findActive() {
    const now = new Date();

    return prisma.discounts.findMany({
        where: {
            is_active: true,
            start_date: { lte: now },
            end_date: { gte: now },
            products: {
                is: { is_active: true }
            }
        },
        include: discountInclude,
        orderBy: { start_date: 'asc' }
    });
}

// Find discount by ID
function findById(discount_id) {
    return prisma.discounts.findUnique({
        where: { discount_id },
        include: discountInclude
    });
}

// Create discount
function createDiscount(data) {
    return prisma.discounts.create({
        data,
        include: discountInclude
    });
}

// Update discount
function updateDiscount(discount_id, data) {
    return prisma.discounts.update({
        where: { discount_id },
        data,
        include: discountInclude
    });
}

// Delete discount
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
                    price: true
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
