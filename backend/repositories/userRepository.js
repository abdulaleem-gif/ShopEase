const prisma = require('./prismaClient');

async function createUser(data) {
    return prisma.users.create({
        data,
        select: {
            user_id: true,
            full_name: true,
            email: true,
            role: true,
            created_at: true
        }
    });
}
async function findByEmail(email) {
    return prisma.users.findUnique({
        where: { email },
        select: {
            user_id: true,
            full_name: true,
            email: true,
            password_hash: true,
            role: true
        }
    });
}
async function findById(user_id) {
    return prisma.users.findUnique({
        where: { user_id },
        select: {
            user_id: true,
            full_name: true,
            email: true,
            role: true
        }
    });
}

module.exports = { createUser , findByEmail , findById };